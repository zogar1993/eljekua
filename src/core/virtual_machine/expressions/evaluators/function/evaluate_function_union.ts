import {cast_creatures} from "core/game_state/GameQueries";
import type {ExprCreatures} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_is_at_least} from "core/virtual_machine/expressions/asserts";
import type {Creature} from "core/battlegrid/creatures/Creature";

export const evaluate_function_union = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprCreatures => {
    assert_parameters_amount_is_at_least(node, 2)

    const merged: Array<Creature> = []
    const seen_creature_ids = new Set<number>()

    for (const parameter of node.parameters) {
        const creatures = cast_creatures(game_queries.evaluate(parameter))
        for (const creature of creatures) {
            if (seen_creature_ids.has(creature.id)) continue
            seen_creature_ids.add(creature.id)
            merged.push(creature)
        }
    }

    return {
        type: "creatures",
        value: merged,
    }
}