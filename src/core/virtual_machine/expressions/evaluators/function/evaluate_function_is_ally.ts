import {cast_creature} from "core/game_state/GameQueries";
import type {ExprBoolean} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {are_creatures_allied} from "core/battlegrid/creatures/are_creatures_allied";

export const evaluate_function_is_ally = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprBoolean => {
    assert_parameters_amount_equals(node, 2)

    const parameters = node.parameters.map(parameter => game_queries.evaluate(parameter))

    const a = cast_creature(parameters[0])
    const b = cast_creature(parameters[1])

    return {
        type: "boolean",
        value: a.id !== b.id && are_creatures_allied(a, b),
        description: "is ally",
        params: parameters
    }
}
