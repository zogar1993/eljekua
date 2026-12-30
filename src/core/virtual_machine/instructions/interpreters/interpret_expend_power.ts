import {cast_creature, cast_power} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionExpendPower} from "core/virtual_machine/instructions/instructions";
import {AST} from "core/virtual_machine/expressions/AST_NODE";
import {assert_is_not_included} from "stdlib/assert";

export const interpret_expend_power = ({
                                           instruction,
                                           game_state,
                                           game_queries,
                                       }: InterpretInstructionProps<InstructionExpendPower>) => {
    const {vm_state} = game_state
    const power = cast_power(vm_state.get_variable(instruction.power_label))

    if (power.type.cooldown === "at-will") return

    const creature = cast_creature(game_queries.evaluate(AST.OWNER))

    assert_is_not_included(power.name, creature.expended_power_names)
    creature.expended_power_names.push(power.name)
}