import {cast_creatures} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionTriggerOnAttackConsequence} from "core/virtual_machine/instructions/instructions";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {evaluate_creature_rule_conditions} from "core/battlegrid/creatures/evaluate_creature_rule_conditions";
import {CREATURE_RULE_TRIGGER, type CreatureRuleTriggerInstructions} from "core/battlegrid/creatures/creature_rule";
import type {Expr} from "core/virtual_machine/expressions/types";

export const interpret_trigger_on_attack = ({
                                                game_state,
                                                game_queries,
                                            }: InterpretInstructionProps<InstructionTriggerOnAttackConsequence>) => {
    const {vm_state} = game_state
    const attacker = vm_state.get_acting_creature()
    const targets = cast_creatures(vm_state.get_variable(SYSTEM_KEYWORD.PRIMARY_TARGET))
    const targets_expr = {type: "creatures", value: targets} as const

    vm_state.set_variable(SYSTEM_KEYWORD.TARGETS, targets_expr)

    const on_attack_triggers: Array<OnAttackTrigger> = []

    for (const status of attacker.statuses.get("trigger_instructions")) {
        if (status.rule.trigger !== CREATURE_RULE_TRIGGER.ON_ATTACK) continue
        const rule = status.rule
        if (!evaluate_creature_rule_conditions({rule, attacker, game_queries, vm_state})) continue

        const variables: Record<string, Expr> = {
            ...rule.variables,
            [SYSTEM_KEYWORD.ATTACKER]: {type: "creatures", value: [attacker]},
            [SYSTEM_KEYWORD.TARGETS]: targets_expr,
        }
        on_attack_triggers.push({variables, instructions: rule.instructions})

        if (rule.consume_on_trigger)
            attacker.statuses.remove(s => s === status)
    }

    for (const trigger of on_attack_triggers)
        vm_state.add_scoped_instruction_frame(trigger)
}

type OnAttackTrigger = {
    variables: Record<string, Expr>
    instructions: CreatureRuleTriggerInstructions["instructions"]
}