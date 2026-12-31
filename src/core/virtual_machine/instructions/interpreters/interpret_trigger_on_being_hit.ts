import {cast_creature} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionTriggerOnBeingHit} from "core/virtual_machine/instructions/instructions";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import type {Expr} from "core/virtual_machine/expressions/types";
import {CREATURE_RULE_TRIGGER} from "core/battlegrid/creatures/creature_rule";
import {interpret_trigger} from "core/virtual_machine/instructions/interpreters/interpret_trigger";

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
    const trigger = CREATURE_RULE_TRIGGER.ON_BEING_HIT

    interpret_trigger({creature: defender, trigger, variables, game_queries, vm_state})
}