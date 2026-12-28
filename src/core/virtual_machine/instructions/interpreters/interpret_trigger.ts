import type {Creature} from "core/battlegrid/creatures/Creature";
import {
    type CreatureRuleTrigger,
    type CreatureRuleTriggerInstructions,
} from "core/battlegrid/creatures/creature_rule";
import {cast_boolean, GameQueries} from "core/game_state/GameQueries";
import type {Expr} from "core/virtual_machine/expressions/types";
import type {VMState} from "core/virtual_machine/VMState"

export const interpret_trigger = ({creature, trigger, variables, vm_state, game_queries}: {
    creature: Creature,
    trigger: CreatureRuleTrigger
    variables: Record<string, Expr>,
    vm_state: VMState,
    game_queries: GameQueries
}) => {
    vm_state.add_scoped_instruction_frame({variables, instructions: []})

    const triggers: Array<TriggerInstructionFrame> = []

    for (const status of creature.statuses.get("trigger_instructions").filter(({rule}) => rule.trigger === trigger)) {
        const rule = status.rule

        vm_state.set_variables(rule.variables)
        if (!rule.conditions.every(condition => cast_boolean(game_queries.evaluate(condition)))) continue

        triggers.push({variables: {...variables, ...rule.variables}, instructions: rule.instructions})

        if (rule.consume_on_trigger)
            creature.statuses.remove(s => s === status)
    }

    vm_state.pop_instruction_frame()

    // We add all the triggers at the end so that they don't pollute the stack while evaluating rule conditions
    for (const trigger of triggers)
        vm_state.add_scoped_instruction_frame(trigger)
}

type TriggerInstructionFrame = {
    variables: Record<string, Expr>
    instructions: CreatureRuleTriggerInstructions["instructions"]
}