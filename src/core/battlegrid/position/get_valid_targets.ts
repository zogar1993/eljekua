import {cast_boolean, cast_creature, cast_creatures, cast_positions, type GameQueries} from "core/game_state/GameQueries";
import type {GameState} from "core/game_state/GameState";
import type {BattleGrid} from "core/battlegrid/BattleGrid";
import {is_creature_targetable} from "core/battlegrid/creatures/is_creature_targetable";
import {get_reach} from "core/battlegrid/position/get_reach";
import type {Position} from "core/battlegrid/Position";
import {assert_are_footprint_one, positions_equal, positions_share_surface} from "core/battlegrid/Position";
import {AST, SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import type {InstructionSelectTarget} from "core/virtual_machine/instructions/instructions";
import {assert_unreachable, to_json} from "stdlib/assert";

export const get_valid_targets = ({instruction, battle_grid, game_queries, game_state}: {
    instruction: InstructionSelectTarget,
    battle_grid: BattleGrid,
    game_queries: GameQueries,
    game_state: GameState,
}) => {
    //TODO merge get valid targets with get_reach
    if (instruction.targeting_type === "custom") {
        const owner = cast_creature(game_queries.evaluate(AST.OWNER))
        const {vm_state} = game_state
        const candidate_creatures = cast_creatures(game_queries.evaluate(instruction.targets))
        const creatures = candidate_creatures.filter(creature => {
            vm_state.set_variable(SYSTEM_KEYWORD.FILTER_CREATURE, {type: "creatures", value: [creature]})
            for (const condition of instruction.target_conditions) {
                if (!cast_boolean(game_queries.evaluate(condition)))
                    return false
            }
            return is_creature_targetable({creature, attacker: owner, game_queries, game_state})
        })
        return creatures.map(creature => creature.data.position)
    }

    const in_range = get_reach({instruction, battle_grid, game_queries})

    if (instruction.targeting_type === "area_burst" || instruction.targeting_type === "close_blast")
        return in_range

    if (instruction.targeting_type === "push" || instruction.targeting_type === "pull")
        return in_range

    if (instruction.targeting_type === "movement") {
        const owner = cast_creature(game_queries.evaluate(AST.OWNER))
        const valid_targets = in_range
            .filter(position => !positions_equal(position, owner.data.position))
            .filter(position => !battle_grid.blocks_movement(position, {exclude: [owner]}))

        if (instruction.destination_requirement) {
        //TODO this is a bit fishy, check later
            game_state.vm_state.set_variable(SYSTEM_KEYWORD.TARGETS, {type: "positions", value: valid_targets})
            const possibilities = cast_positions(game_queries.evaluate(instruction.destination_requirement))

            const restricted: Array<Position> = []
            for (const position of valid_targets)
                for (const possibility of possibilities)
                    if (positions_share_surface(position, possibility))
                        restricted.push(position)
            return restricted
        } else
            return valid_targets
    }

    let valid_targets: Array<Position>
    if (instruction.target_type === "terrain") {
        valid_targets = in_range.filter(position => !battle_grid.is_terrain_occupied(position))
    } else if (instruction.target_type === "creature") {
        assert_are_footprint_one(in_range)
        const owner = cast_creature(game_queries.evaluate(AST.OWNER))
        const creatures_in_range = battle_grid.get_creatures_in_positions(in_range)
        const {vm_state} = game_state
        const creatures = creatures_in_range.filter(creature => {
            vm_state.set_variable(SYSTEM_KEYWORD.FILTER_CREATURE, {type: "creatures", value: [creature]})
            for (const condition of instruction.target_conditions) {
                if (!cast_boolean(game_queries.evaluate(condition)))
                    return false
            }
            return is_creature_targetable({creature, attacker: owner, game_queries, game_state})
        })
        valid_targets = creatures.map(creature => creature.data.position)
    } else {
        assert_unreachable(`"${to_json(instruction)}" does not have an instruction targeting_type`)
    }

    const results: Array<Position> = []
    const excluded_positions = ('exclude' in instruction ? instruction.exclude : [])
        .flatMap(node => cast_positions(game_queries.evaluate(node)))
    for (const position of valid_targets) {
        if (excluded_positions.some(excluded => positions_share_surface(excluded, position))) continue
        results.push(position)
    }

    return results
}