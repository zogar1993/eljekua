import {cast_creature} from "core/game_state/GameQueries";
import type {ExprNumberResolved} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {get_creature_speed} from "core/battlegrid/creatures/get_creature_speed";

export const evaluate_function_speed = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprNumberResolved => {
    assert_parameters_amount_equals(node, 1)

    const creature = cast_creature(game_queries.evaluate(node.parameters[0]))

    return {
        type: "number_resolved",
        value: get_creature_speed({creature}),
        description: "speed",
    }
}