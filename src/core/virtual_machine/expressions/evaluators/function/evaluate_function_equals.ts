import type {Expr, ExprBoolean} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {cast_creature} from "core/game_state/GameQueries";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {assert_is_type, assert_unreachable} from "stdlib/assert";

export const evaluate_function_equals = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprBoolean => {
    assert_parameters_amount_equals(node, 2)

    const parameter1 = game_queries.evaluate(node.parameters[0])
    const parameter2 = game_queries.evaluate(node.parameters[1])

    return {
        type: "boolean",
        value: are_parameters_equal(parameter1, parameter2),
        description: "equals",
        params: [parameter1, parameter2],
    }
}

function are_parameters_equal(parameter1: Expr, parameter2: Expr) {
    switch (parameter1.type) {
        case "string":
            assert_is_type(parameter2, "string")
            return parameter1.value === parameter2.value
        case "number_resolved":
            assert_is_type(parameter2, "number_resolved")
            return parameter1.value === parameter2.value
        case "creatures":
            assert_is_type(parameter2, "creatures")
            return cast_creature(parameter1).id === cast_creature(parameter2).id
        default:
            assert_unreachable(`${parameter1.type} is not supported on $equals function`)
    }
}