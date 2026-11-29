import {cast_number} from "core/game_state/GameQueries";
import type {ExprBoolean} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";

export const evaluate_function_is_greater_or_equal = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprBoolean => {
    assert_parameters_amount_equals(node, 2)

    const parameters = node.parameters.map(parameter => game_queries.evaluate(parameter))

    const a = cast_number(parameters[0])
    const b = cast_number(parameters[1])
    return {
        type: "boolean",
        value: a >= b,
        description: ">=",
        params: parameters
    }
}