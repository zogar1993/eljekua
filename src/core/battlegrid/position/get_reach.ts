import {cast_creature, cast_position, cast_number, type GameQueries} from "core/game_state/GameQueries";
import {get_reach_movement} from "core/battlegrid/position/get_reach_movement";
import {get_reach_melee} from "core/battlegrid/position/get_reach_melee";
import {get_reach_adjacent} from "core/battlegrid/position/get_reach_adjacent";
import {get_reach_line_of_sight} from "core/battlegrid/position/get_reach_line_of_sight";
import {positions_share_surface} from "core/battlegrid/Position";
import {get_reach_pull} from "core/battlegrid/position/get_reach_pull";
import {get_reach_push} from "core/battlegrid/position/get_reach_push";
import type {BattleGrid} from "core/battlegrid/BattleGrid";
import {AST} from "core/virtual_machine/expressions/AST_NODE";
import type {InstructionSelectTarget} from "core/virtual_machine/instructions/instructions";
import {get_reach_line_of_effect} from "core/battlegrid/position/get_reach_line_of_effect";


export const get_reach = ({instruction, battle_grid, game_queries}: {
    instruction: InstructionSelectTarget,
    battle_grid: BattleGrid,
    game_queries: GameQueries
}) => {
    switch (instruction.targeting_type) {
        case "movement": {
            const creature = cast_creature(game_queries.evaluate(AST.OWNER))
            const distance = cast_number(game_queries.evaluate(instruction.distance))
            return get_reach_movement({creature, distance, battle_grid})
        }
        case "melee_weapon": {
            const origin = cast_creature(game_queries.evaluate(AST.OWNER)).data.position
            return get_reach_melee({origin, battle_grid})
        }
        case "adjacent": {
            const origin = cast_creature(game_queries.evaluate(AST.OWNER)).data.position
            return get_reach_adjacent({origin, battle_grid})
        }
        case "line_of_sight": {
            const origin = cast_creature(game_queries.evaluate(AST.OWNER)).data.position
            return get_reach_line_of_sight({origin, battle_grid})
        }
        case "ranged":
        case "area_burst": {
            const origin = cast_creature(game_queries.evaluate(AST.OWNER)).data.position
            const max_distance = cast_number(game_queries.evaluate(instruction.distance))
            return get_reach_line_of_effect({origin, max_distance, battle_grid})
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
        case "custom":
            return []
        default: {
            throw `targeting type '${(instruction as InstructionSelectTarget).type}' not supported`
        }
    }
}