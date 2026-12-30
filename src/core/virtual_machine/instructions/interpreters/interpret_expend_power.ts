import {cast_creature} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionExpendPower} from "core/virtual_machine/instructions/instructions";
import {AST} from "core/virtual_machine/expressions/AST_NODE";
import {assert_is_not_included} from "stdlib/assert";
import {power_registry} from "core/compiler/power_registry";

export const interpret_expend_power = ({
                                           instruction,
                                           game_queries,
                                       }: InterpretInstructionProps<InstructionExpendPower>) => {
    const power = power_registry.get(instruction.power_id)
    if (power.type.cooldown === "at-will") return

    const creature = cast_creature(game_queries.evaluate(AST.OWNER))

    assert_is_not_included(power.id, creature.used_power_ids)

    creature.used_power_ids.push(power.id)
}