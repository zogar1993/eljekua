import type {ExprCreatures} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";

export const evaluate_function_active_creatures = ({node, game_state}: EvaluateAstProps<AstNodeFunction>): ExprCreatures => {
    assert_parameters_amount_equals(node, 0)

    return {
        type: "creatures",
        value: game_state.creatures.get_all(),
    }
}