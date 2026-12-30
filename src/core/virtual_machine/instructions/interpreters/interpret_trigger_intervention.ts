import {cast_boolean, cast_creature, cast_numbers_resolved, type GameQueries} from "core/game_state/GameQueries";
import type {GameState} from "core/game_state/GameState";
import {
    can_creature_expend_power,
    type Creature,
    has_creature_action_available
} from "core/battlegrid/creatures/Creature";
import type {Power, TriggerInterception, TriggerTiming} from "core/virtual_machine/Power";
import {TRIGGER_INTERCEPTION} from "core/virtual_machine/Power";
import type {Expr} from "core/virtual_machine/expressions/types";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {type Instruction, INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionTriggerIntervention} from "core/virtual_machine/instructions/instructions";
import type {ActionType} from "core/battlegrid/creatures/ActionType";
import {ACTION_TYPE} from "core/battlegrid/creatures/ActionType";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";

export const interpret_trigger_intervention = ({
                                                   instruction,
                                                   game_state,
                                                   game_queries,
                                               }: InterpretInstructionProps<InstructionTriggerIntervention>) => {
    const activator = cast_creature(game_state.vm_state.get_variable(instruction.activator_label))

    if (instruction.intercept === TRIGGER_INTERCEPTION.CRITICAL_HIT) {
        const hit_statuses = cast_numbers_resolved(game_state.vm_state.get_variable(SYSTEM_KEYWORD.HIT_STATUS_VALUES))
        const has_critical_hit = hit_statuses.some(hit_status => hit_status.value === HIT_STATUS.CRIT)
        if (!has_critical_hit) return
    }

    const potential_triggers = get_potential_triggers({
        game_state,
        game_queries,
        activator,
        intercept: instruction.intercept,
        timing: instruction.timing,
    })

    if (potential_triggers.length === 0) return

    for (const {creature: trigger_owner, powers} of potential_triggers) {
        const frame = create_trigger_frame({activator, trigger_owner, powers})
        game_state.vm_state.add_scoped_instruction_frame(frame)
    }
}

const get_potential_triggers = ({
                                    game_state,
                                    game_queries,
                                    activator,
                                    intercept,
                                    timing,
                                }: {
    game_state: GameState
    game_queries: GameQueries
    activator: Creature
    intercept: TriggerInterception
    timing: TriggerTiming
}): Array<{ creature: Creature, powers: Array<Power> }> => {
    const {vm_state, initiative_order, creatures} = game_state

    vm_state.set_variable(SYSTEM_KEYWORD.TRIGGER_ACTIVATOR, {type: "creatures", value: [activator]})

    const current_turn_creature = initiative_order.get_current_creature()
    return creatures.get_all().map(creature => {
        vm_state.set_variable(SYSTEM_KEYWORD.TRIGGER_OWNER, {type: "creatures", value: [creature]})
        const powers = creature.data.powers.filter(power => {
            if (!power.trigger) return false
            if (!power.trigger.intercepts.includes(intercept)) return false
            if (power.trigger.type !== timing) return false
            if (!can_use_power_on_own_turn(power) && creature === current_turn_creature) return false
            if (!has_creature_action_available({creature, action: power.type.action})) return false
            if (!can_creature_expend_power({creature, power})) return false
            return power.trigger.conditions.every(condition => cast_boolean(game_queries.evaluate(condition)))
        })
        return {creature, powers}
    })
        .filter(({powers}) => powers.length > 0)
}

//TODO allow possibility of disregarding whole movement
const create_trigger_frame = ({activator, trigger_owner: creature, powers}: {
    activator: Creature
    trigger_owner: Creature
    powers: Array<Power>
}): { instructions: Array<Instruction>; variables: Record<string, Expr> } => {

    return {
        instructions: [{
            type: INSTRUCTION_TYPE.OPTIONS,
            options: [
                ...powers.map(power => ({
                    text: power.name,
                    instructions: power.instructions,
                })),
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