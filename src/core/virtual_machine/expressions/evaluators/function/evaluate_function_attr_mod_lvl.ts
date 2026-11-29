import {cast_creature, cast_string} from "core/game_state/GameQueries";
import type {ExprNumberResolved} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {ATTRIBUTE_CODES, type AttributeCode} from "core/character_sheet/attributes";
import {get_creature_attribute_mod_lvl} from "core/character_sheet/get_creature_attribute_mod_lvl";
import {assert_is_included} from "stdlib/assert";

export const evaluate_function_attr_mod_lvl = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprNumberResolved => {
    assert_parameters_amount_equals(node, 2)

    const creature = cast_creature(game_queries.evaluate(node.parameters[0]))
    const attribute = cast_string(game_queries.evaluate(node.parameters[1]))

    assert_is_included(attribute, ATTRIBUTE_CODES)

    return get_creature_attribute_mod_lvl(creature, attribute as AttributeCode)
}
