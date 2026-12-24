import {
    cast_boolean,
    cast_creature,
    cast_creatures,
    cast_number,
    cast_position,
    cast_positions,
    type GameQueries,
} from "core/game_state/GameQueries";
import type {GameState} from "core/game_state/GameState";
import type {BattleGrid} from "core/battlegrid/BattleGrid";
import {is_creature_targetable} from "core/battlegrid/creatures/is_creature_targetable";
import type {Position} from "core/battlegrid/Position";
import {assert_are_footprint_one, positions_equal, positions_share_surface} from "core/battlegrid/Position";
import {get_reach_adjacent} from "core/battlegrid/position/get_reach_adjacent";
import {get_reach_line_of_effect} from "core/battlegrid/position/get_reach_line_of_effect";
import {get_reach_line_of_sight} from "core/battlegrid/position/get_reach_line_of_sight";
import {get_reach_melee} from "core/battlegrid/position/get_reach_melee";
import {get_reach_movement} from "core/battlegrid/position/get_reach_movement";
import {get_reach_pull} from "core/battlegrid/position/get_reach_pull";
import {get_reach_push} from "core/battlegrid/position/get_reach_push";
import {AST, SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import type {InstructionSelectTarget} from "core/virtual_machine/instructions/instructions";
import {assert_unreachable, to_json} from "stdlib/assert";

export const get_valid_targets = ({instruction, battle_grid, game_queries, game_state}: {
    instruction: InstructionSelectTarget,
    battle_grid: BattleGrid,
    game_queries: GameQueries,
    game_state: GameState,
}) => {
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

    let in_range: Array<Position>
    switch (instruction.targeting_type) {
        case "movement": {
            const owner = cast_creature(game_queries.evaluate(AST.OWNER))
            const distance = cast_number(game_queries.evaluate(instruction.distance))
            const in_range = get_reach_movement({creature: owner, distance, battle_grid})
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
        case "melee_weapon": {
            const origin = cast_creature(game_queries.evaluate(AST.OWNER)).data.position
            in_range = get_reach_melee({origin, battle_grid})
            break
        }
        case "adjacent": {
            const origin = cast_creature(game_queries.evaluate(AST.OWNER)).data.position
            in_range = get_reach_adjacent({origin, battle_grid})
            break
        }
        case "line_of_sight": {
            const origin = cast_creature(game_queries.evaluate(AST.OWNER)).data.position
            in_range = get_reach_line_of_sight({origin, battle_grid})
            break
        }
        case "area_burst": {
            const origin = cast_creature(game_queries.evaluate(AST.OWNER)).data.position
            const max_distance = cast_number(game_queries.evaluate(instruction.distance))
            return get_reach_line_of_effect({origin, max_distance, battle_grid})
        }
        case "ranged": {
            const origin = cast_creature(game_queries.evaluate(AST.OWNER)).data.position
            const max_distance = cast_number(game_queries.evaluate(instruction.distance))
            in_range = get_reach_line_of_effect({origin, max_distance, battle_grid})
            break
        }
        case "close_blast": {
            const origin = cast_creature(game_queries.evaluate(AST.OWNER)).data.position
            const max_distance = cast_number(game_queries.evaluate(instruction.size))
            const reach = get_reach_line_of_effect({origin, max_distance, battle_grid})
            return reach.filter(position => !positions_share_surface(origin, position))
        }
        case "push": {
            const anchor = cast_position(game_queries.evaluate(instruction.anchor))
            const defender = cast_creature(game_queries.evaluate(instruction.defender))
            const distance = cast_number(game_queries.evaluate(instruction.distance))
            return get_reach_push({anchor, defender, distance, battle_grid})
        }
        case "pull": {
            const anchor = cast_position(game_queries.evaluate(instruction.anchor))
            const defender = cast_creature(game_queries.evaluate(instruction.defender))
            const distance = cast_number(game_queries.evaluate(instruction.distance))
            return get_reach_pull({anchor, defender, distance, battle_grid})
        }
        default: {
            throw `targeting type '${(instruction as InstructionSelectTarget).type}' not supported`
        }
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