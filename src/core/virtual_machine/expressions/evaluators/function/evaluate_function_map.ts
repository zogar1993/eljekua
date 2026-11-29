import {cast_number_resolved_expr, cast_collection} from "core/game_state/GameQueries";
import type {AstNode} from "core/expressions/parser/nodes/AstNode";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import type {ExprNumbers} from "core/virtual_machine/expressions/types";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {AST_NODE} from "../../AST_NODE";

export const evaluate_function_map = ({node, game_state, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprNumbers => {
    assert_parameters_amount_equals(node, 3)

    const variable_name = AST_NODE.as_keyword(node.parameters[1]).value
    const expression = node.parameters[2]
    const {vm_state} = game_state
    const results = []

    for (const collection of cast_collection(game_queries.evaluate(node.parameters[0]))) {
        vm_state.set_variable(variable_name, collection)
        results.push(cast_number_resolved_expr(game_queries.evaluate(expression)))
    }

    return {
        type: "numbers",
        value: results,
    }
}
