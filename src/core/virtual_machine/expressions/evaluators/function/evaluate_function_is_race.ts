import {cast_creature, cast_string} from "core/game_state/GameQueries";
import type {ExprBoolean} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";

export const evaluate_function_is_race = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprBoolean => {
    assert_parameters_amount_equals(node, 2)

    const parameters = node.parameters.map(parameter => game_queries.evaluate(parameter))
    const creature = cast_creature(parameters[0])
    const race = cast_string(parameters[1])

    return {
        type: "boolean",
        value: creature.data.race === race,
        description: "is race",
        params: parameters,
    }
}