import {cast_creature} from "core/game_state/GameQueries";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import type {ExprBoolean} from "core/virtual_machine/expressions/types";
import {Creature} from "core/battlegrid/creatures/Creature";

export const evaluate_function_is_bloodied = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprBoolean => {
    assert_parameters_amount_equals(node, 1)

    const creature = cast_creature(game_queries.evaluate(node.parameters[0]))

    return {
        type: "boolean",
        value: creature.data.hp_current <= get_creature_bloodied_value({creature}),
        description: "is bloodied",
    }
}

const get_creature_bloodied_value = ({creature}: { creature: Creature }): number =>
    Math.floor(creature.data.hp_max / 2)