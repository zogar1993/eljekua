import {cast_creature} from "core/game_state/GameQueries";
import type {ExprNumberResolved} from "core/virtual_machine/expressions/types";
import type {EvaluateFunctionProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {SIZE} from "core/battlegrid/creatures/SIZES";

export const evaluate_function_size = ({node, game_state, game_queries}: EvaluateFunctionProps): ExprNumberResolved => {
    assert_parameters_amount_equals(node, 1)

    const creature = cast_creature(game_queries.evaluate(node.parameters[0]))

    return {
        type: "number_resolved",
        value: SIZE[creature.data.size],
        description: "size",
    }
}
