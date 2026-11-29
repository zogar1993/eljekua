import {cast_creature, cast_creatures} from "core/game_state/GameQueries";
import type {ExprBoolean} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";

export const evaluate_function_includes = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprBoolean => {
    assert_parameters_amount_equals(node, 2)

    const creatures = cast_creatures(game_queries.evaluate(node.parameters[0]))
    const creature = cast_creature(game_queries.evaluate(node.parameters[1]))

    return {
        type: "boolean",
        value: creatures.includes(creature),
        description: "includes",
        params: [
            {type: "creatures", value: creatures},
            {type: "creatures", value: [creature]},
        ],
    }
}