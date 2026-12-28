import {cast_creature, cast_creatures} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionTriggerOnAttackConsequence} from "core/virtual_machine/instructions/instructions";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import type {Expr} from "core/virtual_machine/expressions/types";
import {CREATURE_RULE_TRIGGER} from "core/battlegrid/creatures/creature_rule";
import {interpret_trigger} from "core/virtual_machine/instructions/interpreters/interpret_trigger";

export const interpret_trigger_on_attack = ({
                                                game_state,
                                                game_queries,
                                            }: InterpretInstructionProps<InstructionTriggerOnAttackConsequence>) => {
    const {vm_state} = game_state
    const attacker = cast_creature(vm_state.get_variable(SYSTEM_KEYWORD.OWNER))
    const targets = cast_creatures(vm_state.get_variable(SYSTEM_KEYWORD.PRIMARY_TARGET))

    const variables: Record<string, Expr> = {}
    variables[SYSTEM_KEYWORD.ATTACKER] = {type: "creatures", value: [attacker]}
    variables[SYSTEM_KEYWORD.TARGETS] = {type: "creatures", value: targets}
    const trigger = CREATURE_RULE_TRIGGER.ON_ATTACK

    interpret_trigger({creature: attacker, trigger, variables, game_queries, vm_state})
}