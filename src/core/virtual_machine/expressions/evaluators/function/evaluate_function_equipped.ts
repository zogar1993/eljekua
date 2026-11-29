import {cast_creature, cast_string} from "core/game_state/GameQueries";
import {has_creature_equipped} from "core/battlegrid/creatures/Creature";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import type {ExprBoolean} from "core/virtual_machine/expressions/types";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {AST_NODE} from "core/virtual_machine/expressions/AST_NODE";

export const evaluate_function_equipped = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprBoolean => {
    assert_parameters_amount_equals(node, 2)
    const creature_expr = game_queries.evaluate(AST_NODE.as_keyword(node.parameters[0]))
    const creature = cast_creature(creature_expr)
    const text_expr = game_queries.evaluate(AST_NODE.as_string(node.parameters[1]))
    const text = cast_string(text_expr)

    return {
        type: "boolean",
        value: has_creature_equipped(),
        description: "equipped",
        params: [creature_expr, text_expr]
    }
}
