import {cast_creatures, cast_creature, cast_numbers_resolved} from "core/game_state/GameQueries";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {to_hit_status_number} from "core/virtual_machine/expressions/hit_status_utils";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionSetHitStatus} from "core/virtual_machine/instructions/instructions";
import {assert_have_equal_length} from "stdlib/assert";

export const interpret_set_hit_status = ({
                                             instruction,
                                             game_state,
                                         }: InterpretInstructionProps<InstructionSetHitStatus>) => {
    const {vm_state} = game_state
    const target = cast_creature(vm_state.get_variable(instruction.target_label))

    const defenders = vm_state.has_variable(SYSTEM_KEYWORD.HIT_STATUS_DEFENDERS) ?
        [...cast_creatures(vm_state.get_variable(SYSTEM_KEYWORD.HIT_STATUS_DEFENDERS))] :
        []
    const hit_statuses = vm_state.has_variable(SYSTEM_KEYWORD.HIT_STATUS_VALUES) ?
        [...cast_numbers_resolved(vm_state.get_variable(SYSTEM_KEYWORD.HIT_STATUS_VALUES))] :
        []

    assert_have_equal_length(defenders, hit_statuses)

    const index = defenders.indexOf(target)
    if (index === -1) {
        defenders.push(target)
        hit_statuses.push(to_hit_status_number(instruction.status))
    } else {
        hit_statuses[index] = to_hit_status_number(instruction.status)
    }

    vm_state.set_variable(SYSTEM_KEYWORD.HIT_STATUS_DEFENDERS, {type: "creatures", value: defenders})
    vm_state.set_variable(SYSTEM_KEYWORD.HIT_STATUS_VALUES, {type: "numbers", value: hit_statuses})
}