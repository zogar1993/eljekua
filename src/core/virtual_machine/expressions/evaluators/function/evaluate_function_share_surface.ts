import {cast_position} from "core/game_state/GameQueries";
import type {ExprBoolean} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {positions_share_surface} from "core/battlegrid/Position";

export const evaluate_function_share_surface = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprBoolean => {
    assert_parameters_amount_equals(node, 2)

    const parameters = node.parameters.map(parameter => game_queries.evaluate(parameter))

    const a = cast_position(parameters[0])
    const b = cast_position(parameters[1])

    return {
        type: "boolean",
        value: positions_share_surface(a, b),
        description: "share_surface",
        params: parameters,
    }
}