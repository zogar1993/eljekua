import {cast_attack_rolls} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {
    Instruction,
    InstructionAttackRollConsequence,
    InstructionSaveVariable
} from "core/virtual_machine/instructions/instructions";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {evaluate_creature_rule_conditions} from "core/battlegrid/creatures/evaluate_creature_rule_conditions";
import type {CreatureRuleOnHit} from "core/battlegrid/creatures/creature_rule";
import type {Expr} from "core/virtual_machine/expressions/types";

//TODO this should change to not ad more frames and instead work as a plain bytecode
export const interpret_attack_roll_consequence = ({
                                                      game_state,
                                                      instruction,
                                                      game_events,
                                                      game_queries
                                                  }: InterpretInstructionProps<InstructionAttackRollConsequence>) => {
    const {vm_state} = game_state
    const attack_rolls = cast_attack_rolls(vm_state.get_variable(SYSTEM_KEYWORD.HIT_STATUS))
    const attacker = vm_state.get_acting_creature()
    const entries = [...attack_rolls.entries()]

    const new_instructions: Array<Instruction> = []
    const on_hit_triggers: Array<OnHitTrigger> = []

    entries.forEach(([defender, hit_status]) => {
        new_instructions.push(save_variable_instruction(defender.id, instruction.defender_label))
        //TODO these on hit reactions could me moved to its own instruction
        const is_hit = hit_status >= HIT_STATUS.HIT
        if (is_hit) {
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

            new_instructions.push(...instruction.hit)
        } else {
            game_events.on_creature_missed.raise(defender)
            new_instructions.push(...instruction.miss)
        }
    })

    vm_state.add_child_instruction_frame({instructions: new_instructions})

    for (const trigger of on_hit_triggers)
        vm_state.add_scoped_instruction_frame(trigger)
}

type OnHitTrigger = {
    variables: Record<string, Expr>
    instructions: CreatureRuleOnHit["instructions"]
}

const save_variable_instruction = (origin: number, destination: string): InstructionSaveVariable => ({
    type: INSTRUCTION_TYPE.SAVE_VARIABLE,
    value: {type: "function", name: "creature_by_id", parameters: [{type: "number", value: origin}]},
    label: destination
})