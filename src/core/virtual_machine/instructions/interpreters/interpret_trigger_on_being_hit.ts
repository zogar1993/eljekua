import {cast_boolean, cast_creature, GameQueries} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionTriggerOnBeingHit} from "core/virtual_machine/instructions/instructions";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {CREATURE_RULE_TRIGGER, type CreatureRuleTriggerInstructions} from "core/battlegrid/creatures/creature_rule";
import type {Expr} from "core/virtual_machine/expressions/types";
import {Creature} from "core/battlegrid/creatures/Creature";
import {VMState} from "core/virtual_machine/VMState";

export const interpret_trigger_on_being_hit = ({
                                                   game_state,
                                                   game_queries,
                                                   instruction,
                                               }: InterpretInstructionProps<InstructionTriggerOnBeingHit>) => {
    const {vm_state} = game_state
    const attacker = cast_creature(vm_state.get_variable(SYSTEM_KEYWORD.OWNER))
    const defender = cast_creature(vm_state.get_variable(instruction.defender_label))

    const variables: Record<string, Expr> = {}
    variables[SYSTEM_KEYWORD.ATTACKER] = {type: "creatures", value: [attacker]}
    variables[SYSTEM_KEYWORD.DEFENDER] = {type: "creatures", value: [defender]}

    interpret_trigger({creature: defender, variables, game_queries, vm_state})

}

const interpret_trigger = ({creature, variables, vm_state, game_queries}: {
    creature: Creature,
    variables: Record<string, Expr>,
    vm_state: VMState,
    game_queries: GameQueries
}) => {
    vm_state.add_scoped_instruction_frame({variables, instructions: []})

    const on_being_hit_triggers: Array<OnBeingHitTrigger> = []

    //TODO statuses that run triggers are not the same to the rest, we could group the trigger ones
    for (const status of creature.statuses.get("trigger_instructions")) {
        if (status.rule.trigger !== CREATURE_RULE_TRIGGER.ON_BEING_HIT) continue
        const rule = status.rule

        vm_state.set_variables(rule.variables)
        if (!rule.conditions.every(condition => cast_boolean(game_queries.evaluate(condition)))) continue

        on_being_hit_triggers.push({variables: {...variables, ...rule.variables}, instructions: rule.instructions})

        if (rule.consume_on_trigger)
            creature.statuses.remove(s => s === status)
    }

    vm_state.pop_instruction_frame()

    for (const trigger of on_being_hit_triggers)
        vm_state.add_scoped_instruction_frame(trigger)

}

type OnBeingHitTrigger = {
    variables: Record<string, Expr>
    instructions: CreatureRuleTriggerInstructions["instructions"]
}