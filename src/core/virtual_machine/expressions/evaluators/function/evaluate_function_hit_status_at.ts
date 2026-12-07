import type {ExprNumberResolved} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {get_attack_roll_entry_at} from "core/virtual_machine/expressions/attack_roll_entries";

export const evaluate_function_hit_status_at = ({
                                                    node,
                                                    game_queries,
                                                }: EvaluateAstProps<AstNodeFunction>): ExprNumberResolved => {
    assert_parameters_amount_equals(node, 2)

    const attack_rolls_expr = game_queries.evaluate(node.parameters[0])
    const index_expr = game_queries.evaluate(node.parameters[1])
    const [, hit_status] = get_attack_roll_entry_at(attack_rolls_expr, index_expr)

    return {
        type: "number_resolved",
        value: hit_status,
        description: "hit_status_at",
    }
}