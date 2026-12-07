import {cast_creature} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionTriggerOnHit} from "core/virtual_machine/instructions/instructions";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {evaluate_creature_rule_conditions} from "core/battlegrid/creatures/evaluate_creature_rule_conditions";
import type {CreatureRuleOnHit} from "core/battlegrid/creatures/creature_rule";
import type {Expr} from "core/virtual_machine/expressions/types";

export const interpret_trigger_on_hit = ({
                                             game_state,
                                             game_queries,
                                             instruction,
                                         }: InterpretInstructionProps<InstructionTriggerOnHit>) => {
    const {vm_state} = game_state
    const attacker = vm_state.get_acting_creature()
    const defender = cast_creature(vm_state.get_variable(instruction.defender_label))

    const on_hit_triggers: Array<OnHitTrigger> = []

    for (const status of defender.statuses.get("on_hit")) {
        const rule = status.rule
        if (!evaluate_creature_rule_conditions({rule, attacker, game_queries, vm_state})) continue

        const variables = {...rule.variables}
        variables[SYSTEM_KEYWORD.ATTACKER] = {type: "creatures", value: [attacker]}
        variables[SYSTEM_KEYWORD.DEFENDER] = {type: "creatures", value: [defender]}
        on_hit_triggers.push({variables, instructions: rule.instructions})

        //TODO should have a cleaner removal
        if (rule.consume_on_trigger)
            defender.statuses.remove(s => s === status)
    }

    for (const trigger of on_hit_triggers)
        vm_state.add_scoped_instruction_frame(trigger)
}

type OnHitTrigger = {
    variables: Record<string, Expr>
    instructions: CreatureRuleOnHit["instructions"]
}