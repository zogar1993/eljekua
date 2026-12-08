import type {Expr, ExprNumberResolved} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {assert_unreachable} from "stdlib/assert";

const get_array_length = (expr: Expr): number => {
    if (expr.type === "creatures") return expr.value.length
    if (expr.type === "positions") return expr.value.length
    if (expr.type === "numbers") return expr.value.length
    return assert_unreachable(`count expects an array expression but got '${expr.type}'`)
}

export const evaluate_function_count = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprNumberResolved => {
    assert_parameters_amount_equals(node, 1)

    const value = get_array_length(game_queries.evaluate(node.parameters[0]))

    return {
        type: "number_resolved",
        value,
        description: "count",
    }
}
