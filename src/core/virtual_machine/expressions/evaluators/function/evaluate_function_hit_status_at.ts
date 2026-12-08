import {cast_number, cast_numbers_resolved} from "core/game_state/GameQueries";
import type {ExprNumberResolved} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {assert} from "stdlib/assert";

//TODO this will convert into a function that gets an item from an array at an index
export const evaluate_function_hit_status_at = ({
                                                    node,
                                                    game_queries,
                                                }: EvaluateAstProps<AstNodeFunction>): ExprNumberResolved => {
    assert_parameters_amount_equals(node, 2)

    const hit_statuses = cast_numbers_resolved(game_queries.evaluate(node.parameters[0]))
    const index = cast_number(game_queries.evaluate(node.parameters[1]))
    assert(index >= 0 && index < hit_statuses.length, () => `hit_status index ${index} is out of bounds`)

    return hit_statuses[index]!
}