import {cast_numbers_resolved} from "core/game_state/GameQueries";
import type {ExprNumberResolved} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_is_at_least} from "core/virtual_machine/expressions/asserts";
import {assert_is_not_empty} from "stdlib/assert";

export const evaluate_function_min = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprNumberResolved => {
    assert_parameters_amount_is_at_least(node, 1)

    const values = node.parameters.map(parameter => game_queries.evaluate(parameter))

    const results: Array<ExprNumberResolved> = []
    for (const value of values)
        results.push(...cast_numbers_resolved(value))

    assert_is_not_empty(results)

    return {
        type: "number_resolved",
        value: Math.min(...results.map(number => number.value)),
        description: "min",
        params: results,
    }
}
