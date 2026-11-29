import type {ExprBoolean} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_is_at_least} from "core/virtual_machine/expressions/asserts";
import {assert} from "stdlib/assert";

export const evaluate_function_and = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprBoolean => {
    assert_parameters_amount_is_at_least(node, 2)

    const parameters = node.parameters.map(parameter => game_queries.evaluate(parameter))

    assert(parameters.every(parameter => parameter.type === "boolean"), () => `Expected all '$and()' parameters to evaluate to booleans, but found '${JSON.stringify(parameters)}'`)

    const result = (parameters as Array<ExprBoolean>).every(parameter => parameter.value)

    return {
        type: "boolean",
        value: result,
        description: "not_equals",
        params: parameters
    }
}