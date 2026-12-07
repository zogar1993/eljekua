import {cast_boolean, type GameQueries} from "core/game_state/GameQueries";
import type {GameState} from "core/game_state/GameState";
import {type Creature, has_creature_action_available} from "core/battlegrid/creatures/Creature";
import type {Power, TriggerInterception, TriggerTiming} from "core/expressions/parser/transform_power_ir_into_vm_representation";
import type {Expr} from "core/virtual_machine/expressions/types";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {type Instruction, INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import type {ActionType} from "core/battlegrid/creatures/ActionType";
import {ACTION_TYPE} from "core/battlegrid/creatures/ActionType";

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
                return power.trigger.conditions.every(condition => cast_boolean(game_queries.evaluate(condition)))
            })
            return {creature, powers}
        })
        .filter(({powers}) => powers.length > 0)
}

// TODO this could be moved to its own instruction
export const offer_trigger_reactions = ({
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
}): void => {
    const potential_triggers = get_potential_triggers({game_state, game_queries, activator, intercept, timing})

    if (potential_triggers.length === 0) return

    for (const {creature: trigger_owner, powers} of potential_triggers) {
        const frame = create_trigger_frame({activator, trigger_owner, powers})
        game_state.vm_state.add_scoped_instruction_frame(frame)
    }
}

//TODO allow possibility of disregarding whole movement
const create_trigger_frame = ({activator, trigger_owner: creature, powers}: {
    activator: Creature
    trigger_owner: Creature
    powers: Array<Power>
}): { instructions: Array<Instruction>; variables: Record<string, Expr> } => ({
    instructions: [{
        type: INSTRUCTION_TYPE.OPTIONS,
        options: [
            ...powers.map(power => ({
                text: power.name,
                instructions: power.instructions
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
    }
})

const OTHER_TURN_ACTIONS: Array<ActionType> = [ACTION_TYPE.OPPORTUNITY, ACTION_TYPE.IMMEDIATE] as const
const can_use_power_on_own_turn = (power: Power) => !OTHER_TURN_ACTIONS.includes(power.type.action)