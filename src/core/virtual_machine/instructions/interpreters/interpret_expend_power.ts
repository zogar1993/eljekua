import {cast_creature} from "core/game_state/GameQueries";
import {can_creature_expend_power, mark_creature_power_used} from "core/battlegrid/creatures/Creature";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionExpendPower} from "core/virtual_machine/instructions/instructions";
import {AST} from "core/virtual_machine/expressions/AST_NODE";
import {assert_is_true} from "stdlib/assert";
import {power_registry} from "core/compiler/power_registry";

export const interpret_expend_power = ({
                                           instruction,
                                           game_queries,
                                       }: InterpretInstructionProps<InstructionExpendPower>) => {
    const power = power_registry.get(instruction.power_id)
    const creature = cast_creature(game_queries.evaluate(AST.OWNER))
//TODO P0 this is not very tidy, and i will care after merging the powers re architecture
    assert_is_true(can_creature_expend_power({creature, power}))
    mark_creature_power_used({creature, power})
}