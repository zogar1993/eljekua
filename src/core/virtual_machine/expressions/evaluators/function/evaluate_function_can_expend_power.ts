import {cast_creature, cast_power} from "core/game_state/GameQueries";
import {can_creature_expend_power} from "core/battlegrid/creatures/Creature";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import type {ExprBoolean} from "core/virtual_machine/expressions/types";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {AST, AST_NODE} from "core/virtual_machine/expressions/AST_NODE";

export const evaluate_function_can_expend_power = ({node, game_state, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprBoolean => {
    assert_parameters_amount_equals(node, 1)
    const {vm_state} = game_state
    const power_label = AST_NODE.as_keyword(node.parameters[0]).value
    const power = cast_power(vm_state.get_variable(power_label))
    const owner = cast_creature(game_queries.evaluate(AST.OWNER))

    return {
        type: "boolean",
        value: can_creature_expend_power({creature: owner, power}),
        description: "can expend power",
    }
}