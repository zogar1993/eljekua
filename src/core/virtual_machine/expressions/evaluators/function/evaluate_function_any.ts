import {cast_boolean, cast_creatures} from "core/game_state/GameQueries";
import type {ExprBoolean} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";

export const evaluate_function_any = ({node, game_state, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprBoolean => {
    assert_parameters_amount_equals(node, 2)

    const creatures = cast_creatures(game_queries.evaluate(node.parameters[0]))
    const condition = node.parameters[1]
    const {vm_state} = game_state

    for (const creature of creatures) {
        vm_state.set_variable(SYSTEM_KEYWORD.FILTER_CREATURE, {type: "creatures", value: [creature]})
        if (cast_boolean(game_queries.evaluate(condition)))
            return {type: "boolean", value: true, description: "any"}
    }

    return {type: "boolean", value: false, description: "any"}
}