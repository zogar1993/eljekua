import {cast_creature} from "core/game_state/GameQueries";
import type {ExprCreatures} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import type {BattleGrid} from "core/battlegrid/BattleGrid";
import type {Creature} from "core/battlegrid/creatures/Creature";
import {PositionFootprintOne, positions_share_surface} from "core/battlegrid/Position";

export const evaluate_function_adjacent_creatures = ({node, game_state, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprCreatures => {
    assert_parameters_amount_equals(node, 1)

    const creature = cast_creature(game_queries.evaluate(node.parameters[0]))

    return {
        type: "creatures",
        value: get_adjacent_creatures({creature, battle_grid: game_state.battle_grid}),
    }
}

const get_adjacent_creatures = ({creature, battle_grid}: {
    creature: Creature
    battle_grid: BattleGrid
}): Array<Creature> => {
    const position = creature.data.position
    const distance = 1
    const footprint = position.footprint

    const lower_x = Math.max(0, position.x - distance)
    const upper_x = Math.min(battle_grid.size.x - 1, position.x + footprint + distance - 1)
    const lower_y = Math.max(0, position.y - distance)
    const upper_y = Math.min(battle_grid.size.y - 1, position.y + footprint + distance - 1)

    const adjacent_positions: Array<PositionFootprintOne> = []
    for (let x = lower_x; x <= upper_x; x++)
        for (let y = lower_y; y <= upper_y; y++) {
            const p: PositionFootprintOne = {x, y, footprint: 1}
            if (!positions_share_surface(position, p))
                adjacent_positions.push({x, y, footprint: 1});
        }

    return battle_grid.get_creatures_in_positions(adjacent_positions)
}
