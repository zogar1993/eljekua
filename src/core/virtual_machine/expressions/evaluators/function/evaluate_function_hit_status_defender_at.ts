import {cast_creatures, cast_number} from "core/game_state/GameQueries";
import type {ExprCreatures} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {assert} from "stdlib/assert";

export const evaluate_function_hit_status_defender_at = ({
                                                             node,
                                                             game_queries,
                                                         }: EvaluateAstProps<AstNodeFunction>): ExprCreatures => {
    assert_parameters_amount_equals(node, 2)

    const defenders = cast_creatures(game_queries.evaluate(node.parameters[0]))
    const index = cast_number(game_queries.evaluate(node.parameters[1]))
    assert(index >= 0 && index < defenders.length, () => `hit_status_defender index ${index} is out of bounds`)

    return {
        type: "creatures",
        value: [defenders[index]!],
    }
}