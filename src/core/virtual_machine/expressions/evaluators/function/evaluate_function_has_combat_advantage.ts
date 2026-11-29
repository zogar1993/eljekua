import {cast_creature} from "core/game_state/GameQueries";
import type {ExprBoolean} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {has_combat_advantage} from "core/battlegrid/queries/has_combat_advantage";

export const evaluate_function_has_combat_advantage = ({node, game_state, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprBoolean => {
    assert_parameters_amount_equals(node, 2)

    const parameters = node.parameters.map(parameter => game_queries.evaluate(parameter))

    const attacker = cast_creature(parameters[0])
    const defender = cast_creature(parameters[1])

    return {
        type: "boolean",
        value: has_combat_advantage({attacker, defender, battle_grid: game_state.battle_grid}),
        description: "has combat advantage",
        params: parameters,
    }
}
