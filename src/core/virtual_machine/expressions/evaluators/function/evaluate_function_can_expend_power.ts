import {cast_creature, cast_number} from "core/game_state/GameQueries";
import {can_creature_expend_power} from "core/battlegrid/creatures/Creature";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import type {ExprBoolean} from "core/virtual_machine/expressions/types";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {AST} from "core/virtual_machine/expressions/AST_NODE";
import {resolve_power} from "core/virtual_machine/resolve_power";

export const evaluate_function_can_expend_power = ({node, game_state, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprBoolean => {
    assert_parameters_amount_equals(node, 1)
    const power_id = cast_number(game_queries.evaluate(node.parameters[0]))
    const power = resolve_power({game_state, power_id})
    const owner = cast_creature(game_queries.evaluate(AST.OWNER))

    return {
        type: "boolean",
        value: can_creature_expend_power({creature: owner, power}),
        description: "can expend power",
    }
}