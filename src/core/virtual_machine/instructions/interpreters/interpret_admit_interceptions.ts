import {cast_boolean, cast_creature, cast_numbers_resolved, type GameQueries} from "core/game_state/GameQueries";
import type {GameState} from "core/game_state/GameState";
import {
    can_creature_expend_power,
    type Creature,
    has_creature_action_available
} from "core/battlegrid/creatures/Creature";
import type {Power, InterceptionKind, InterceptionTiming} from "core/virtual_machine/Power";
import {INTERCEPTION_KIND} from "core/virtual_machine/Power";
import type {Expr} from "core/virtual_machine/expressions/types";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {type Instruction, INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionAdmitInterceptions} from "core/virtual_machine/instructions/instructions";
import type {ActionType} from "core/battlegrid/creatures/ActionType";
import {ACTION_TYPE} from "core/battlegrid/creatures/ActionType";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {create_power_option} from "core/virtual_machine/power_option_helpers";

export const interpret_admit_interceptions = ({
                                                  instruction,
                                                  game_state,
                                                  game_queries,
                                              }: InterpretInstructionProps<InstructionAdmitInterceptions>) => {
    const activator = cast_creature(game_state.vm_state.get_variable(instruction.activator_label))

    if (instruction.kind === INTERCEPTION_KIND.CRITICAL_HIT) {
        const hit_statuses = cast_numbers_resolved(game_state.vm_state.get_variable(SYSTEM_KEYWORD.HIT_STATUS_VALUES))
        const has_critical_hit = hit_statuses.some(hit_status => hit_status.value === HIT_STATUS.CRIT)
        if (!has_critical_hit) return
    }

    const only_creature = instruction.interception_owner_label === undefined
        ? undefined
        : cast_creature(game_state.vm_state.get_variable(instruction.interception_owner_label))

    const eligible = get_eligible_interception_powers({
        game_state,
        game_queries,
        activator,
        kind: instruction.kind,
        timing: instruction.timing,
        only_creature,
    })

    if (eligible.length === 0) return

    for (const {creature: interception_owner, powers} of eligible) {
        const frame = create_interception_options_frame({activator, interception_owner, powers, kind: instruction.kind})
        game_state.vm_state.add_scoped_instruction_frame(frame)
    }
}

const get_eligible_interception_powers = ({
                                             game_state,
                                             game_queries,
                                             activator,
                                             kind,
                                             timing,
                                             only_creature,
                                         }: {
    game_state: GameState
    game_queries: GameQueries
    activator: Creature
    kind: InterceptionKind
    timing: InterceptionTiming
    only_creature?: Creature
}): Array<{ creature: Creature, powers: Array<Power> }> => {
    const {vm_state, initiative_order, creatures} = game_state

    vm_state.set_variable(SYSTEM_KEYWORD.TRIGGER_ACTIVATOR, {type: "creatures", value: [activator]})

    const creatures_to_test = only_creature ? [only_creature] : creatures.get_all()
    const current_turn_creature = initiative_order.get_current_creature()
    return creatures_to_test.map(creature => {
        vm_state.set_variable(SYSTEM_KEYWORD.TRIGGER_OWNER, {type: "creatures", value: [creature]})
        const powers = creature.data.powers.filter(power => {
            if (!power.interception) return false
            if (!power.interception.intercepts.includes(kind)) return false
            if (power.interception.type !== timing) return false
            if (!can_use_power_on_own_turn(power) && creature === current_turn_creature) return false
            if (!has_creature_action_available({creature, action: power.type.action})) return false
            if (!can_creature_expend_power({creature, power})) return false
            return power.interception.conditions.every(condition => cast_boolean(game_queries.evaluate(condition)))
        })
        return {creature, powers}
    })
        .filter(({powers}) => powers.length > 0)
}

//TODO allow possibility of disregarding whole movement
const create_interception_options_frame = ({
                                               activator,
                                               interception_owner: creature,
                                               powers,
                                               kind,
                                           }: {
    activator: Creature
    interception_owner: Creature
    powers: Array<Power>
    kind: InterceptionKind
}): { instructions: Array<Instruction>; variables: Record<string, Expr> } => {
    return {
        instructions: [{
            type: INSTRUCTION_TYPE.OPTIONS,
            options: [
                ...powers.map(power => kind === INTERCEPTION_KIND.ON_BEING_HIT
                    ? create_power_option({
                        power,
                        creature: {type: "keyword", value: SYSTEM_KEYWORD.OWNER},
                        action_type_cost: power.type.action,
                        initialization: [{
                            from_label: SYSTEM_KEYWORD.TRIGGER_ACTIVATOR,
                            to_label: SYSTEM_KEYWORD.PRIMARY_TARGET,
                        }],
                    })
                    : {
                        text: power.name,
                        instructions: power.instructions,
                    }),
                {
                    text: "Ignore",
                    instructions: []
                }
            ]
        }],
        variables: {
            [SYSTEM_KEYWORD.OWNER]: {type: "creatures", value: [creature]},
            [SYSTEM_KEYWORD.TRIGGER_ACTIVATOR]: {type: "creatures", value: [activator]},
        },
    }
}

const OTHER_TURN_ACTIONS: Array<ActionType> = [ACTION_TYPE.OPPORTUNITY, ACTION_TYPE.IMMEDIATE] as const
const can_use_power_on_own_turn = (power: Power) => !OTHER_TURN_ACTIONS.includes(power.type.action)