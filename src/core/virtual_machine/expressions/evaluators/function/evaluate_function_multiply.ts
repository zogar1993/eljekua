import type {ExprNumber} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {
    is_number,
    is_number_resolved,
    multiply_numbers,
    multiply_numbers_resolved,
} from "core/virtual_machine/expressions/number_utils";
import {assert_unreachable} from "stdlib/assert";

export const evaluate_function_multiply = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprNumber => {
    const params = node.parameters.map(parameter => game_queries.evaluate(parameter))

    if (params.every(is_number_resolved))
        return multiply_numbers_resolved(params)

    if (params.every(is_number))
        return multiply_numbers(params)

    return assert_unreachable(`not all params evaluate to numbers on multiply function`)
}