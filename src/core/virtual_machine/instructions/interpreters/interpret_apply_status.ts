import {cast_creature, cast_creatures} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import {add_creature_status, type StatusDuration} from "core/battlegrid/creatures/Creature";
import type {InstructionApplyStatus} from "core/virtual_machine/instructions/instructions";
import {assert_unreachable} from "stdlib/assert";
import {transform_record_values} from "stdlib/record";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {Expr} from "core/virtual_machine/expressions/types";

export const interpret_apply_status = ({
                                           instruction,
                                           game_state,
                                           game_queries,
                                       }: InterpretInstructionProps<InstructionApplyStatus>) => {
    const {vm_state} = game_state
    const targets = cast_creatures(game_queries.evaluate(instruction.target))
    const power_owner = cast_creature(vm_state.get_variable(SYSTEM_KEYWORD.OWNER))


    for (const target of targets) {

        if (instruction.status.type === "marked")
            target.statuses.remove(status => status.rule.type === "marked")

        const variables = transform_record_values(instruction.variables, (label) => vm_state.get_variable(label))
        variables[SYSTEM_KEYWORD.STATUS_AUTHOR] = {type: "creatures", value: [power_owner]}
        variables[SYSTEM_KEYWORD.STATUS_BEARER] = {type: "creatures", value: [target]}
        vm_state.add_scoped_instruction_frame({instructions: [], variables})

        const rule = {...instruction.status, conditions: instruction.conditions, variables}
        const durations = interpret_duration({duration: instruction.duration, variables})

        vm_state.pop_instruction_frame()

        add_creature_status({creature: target, status: {rule, durations}})
    }
}

const interpret_duration = ({duration, variables}: {
    duration: InstructionApplyStatus["duration"],
    variables: Record<string, Expr>,
}): Array<StatusDuration> => {
    return duration.map(duration => {
        switch (duration) {
            case "until_start_of_your_next_turn":
                return {
                    until: "turn_start",
                    creature: cast_creature(variables[SYSTEM_KEYWORD.STATUS_AUTHOR])
                }
            case "until_start_of_next_turn":
                return {
                    until: "turn_start"
                }
            case "until_end_of_your_next_turn":
                return {
                    until: "next_turn_end",
                    creature: cast_creature(variables[SYSTEM_KEYWORD.STATUS_AUTHOR])
                }
            case "until_your_next_attack_roll_against_target":
                return {
                    until: "next_attack_roll_against_target",
                    creature: cast_creature(variables[SYSTEM_KEYWORD.STATUS_BEARER]),
                }
            case "until_end_of_encounter":
                return {
                    until: "encounter_end",
                }
            default:
                assert_unreachable(`duration '${duration}' not supported`)
        }
    })
}