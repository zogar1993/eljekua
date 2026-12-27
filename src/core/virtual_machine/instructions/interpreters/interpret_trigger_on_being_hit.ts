import {cast_creature} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionTriggerOnBeingHit} from "core/virtual_machine/instructions/instructions";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {evaluate_creature_rule_conditions} from "core/battlegrid/creatures/evaluate_creature_rule_conditions";
import type {CreatureRuleOnBeingHit} from "core/battlegrid/creatures/creature_rule";
import type {Expr} from "core/virtual_machine/expressions/types";

export const interpret_trigger_on_being_hit = ({
                                             game_state,
                                             game_queries,
                                             instruction,
                                         }: InterpretInstructionProps<InstructionTriggerOnBeingHit>) => {
    const {vm_state} = game_state
    const attacker = vm_state.get_acting_creature()
    const defender = cast_creature(vm_state.get_variable(instruction.defender_label))

    const on_being_hit_triggers: Array<OnBeingHitTrigger> = []

    //TODO statuses that run triggers are not the same to the rest, we could group the trigger ones
    for (const status of defender.statuses.get("on_being_hit")) {
        const rule = status.rule
        if (!evaluate_creature_rule_conditions({rule, attacker, game_queries, vm_state})) continue

        const variables: Record<string, Expr> = {
            ...rule.variables,
            [SYSTEM_KEYWORD.ATTACKER]: {type: "creatures", value: [attacker]},
            [SYSTEM_KEYWORD.DEFENDER]: {type: "creatures", value: [defender]},
        }
        on_being_hit_triggers.push({variables, instructions: rule.instructions})

        if (rule.consume_on_trigger)
            defender.statuses.remove(s => s === status)
    }

    for (const trigger of on_being_hit_triggers)
        vm_state.add_scoped_instruction_frame(trigger)
}

type OnBeingHitTrigger = {
    variables: Record<string, Expr>
    instructions: CreatureRuleOnBeingHit["instructions"]
}