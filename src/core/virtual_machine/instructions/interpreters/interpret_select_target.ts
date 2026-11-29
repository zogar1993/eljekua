import {cast_creature, cast_number} from "core/game_state/GameQueries";
import type {Position} from "core/battlegrid/Position";
import {assert_is_footprint_one, positions_share_surface} from "core/battlegrid/Position";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import {get_reach_area_burst} from "core/battlegrid/position/get_reach_area_burst";
import {get_valid_targets} from "core/battlegrid/position/get_valid_targets";
import type {Creature} from "core/battlegrid/creatures/Creature";
import type {
    InstructionSelectTarget,
    InstructionSelectTargetMovement,
    InstructionSelectTargetPush
} from "core/virtual_machine/instructions/instructions";
import {INTERACTION_TYPE} from "core/interactions/Interactions";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {get_shortest_path} from "core/battlegrid/queries/get_shortest_path";
import {assert_is_not_empty, assert_is_true, assert_unreachable} from "stdlib/assert";
import {bound_minmax} from "stdlib/bound_minmax";
import {get_creature_defense_for_attack} from "core/character_sheet/get_creature_defense";

export const interpret_select_target = ({
                                            instruction,
                                            game_state,
                                            game_queries
                                        }: InterpretInstructionProps<InstructionSelectTarget>) => {
    const {available_interaction} = game_state
    const {battle_grid, vm_state} = game_state
    const clickable = get_valid_targets({instruction, battle_grid, game_queries, game_state})

    assert_is_not_empty(clickable)

    const owner = cast_creature(vm_state.get_variable(SYSTEM_KEYWORD.OWNER))
    const target_label = instruction.target_label

    if (clickable.length === 1 && instruction.target_label !== SYSTEM_KEYWORD.PRIMARY_TARGET) {
        const position = clickable[0]

        if (instruction.targeting_type === "area_burst") {
            assert_is_footprint_one(position)
            const distance = instruction.radius
            const highlighted_area = get_reach_area_burst({origin: position, distance, battle_grid})
            const target_positions = highlighted_area.filter(p => battle_grid.is_terrain_occupied(p))
            const targets = battle_grid.get_creatures_in_positions(target_positions)

            vm_state.set_variable(target_label, {type: "creatures", value: targets})
        } else if (instruction.targeting_type === "movement") {
            const path = get_shortest_path({creature: owner, destination: position, battle_grid})

            vm_state.set_variable(target_label, {type: "positions", value: path})
        } else if (instruction.targeting_type === "push") {
            vm_state.set_variable(target_label, {type: "positions", value: [position]})
        } else {
            if (instruction.target_type === "terrain") {
                vm_state.set_variable(target_label, {type: "positions", value: [position]})
            } else if ((["creature", "enemy", "ally"].includes(instruction.target_type))) {
                const creature = battle_grid.get_creature_by_position(position)
                vm_state.set_variable(target_label, {type: "creatures", value: [creature]})
            } else {
                assert_unreachable(`instruction not valid: targeting_type '${instruction.targeting_type}' target_type '${instruction.target_type}'`)
            }
        }

        return
    }

    const get_attack_hit_chance_against = (defender: Creature) => {
        if (!("attack_roll" in instruction) || instruction.attack_roll === null) return null

        const attack = cast_number(game_queries.evaluate(instruction.attack_roll.attack))

        const defense_code = instruction.attack_roll.defense
        const defense = get_creature_defense_for_attack({
            defender,
            defense_code,
            attacker: owner,
            game_queries,
            vm_state,
        }).value

        const chance = bound_minmax(0, (attack + 20 - defense + 1) * 5, 100)

        return {attack, defense, chance}

    }

    if (is_path_selection_targeting_type(instruction)) {
        const moving_creature = instruction.targeting_type === "push"
            ? cast_creature(game_queries.evaluate(instruction.defender))
            : owner

        const get_path_to_destination = (destination: Position) => {
            return get_shortest_path({creature: moving_creature, destination, battle_grid})
        }

        const footprint = moving_creature.data.position.footprint

        available_interaction.set_available_interactions({
            type: INTERACTION_TYPE.SELECT_PATH,
            target_label,
            clickable,
            footprint,
            get_path_to_destination,
        })
    } else if (instruction.targeting_type === "area_burst") {
        const get_area_for_position = (position: Position) => {
            assert_is_footprint_one(position)
            return get_reach_area_burst({origin: position, distance: instruction.radius, battle_grid})
        }

        const get_targets_for_position = (position: Position): Array<Creature> => {
            assert_position_is_clickable({position, clickable})

            const area = get_area_for_position(position)
            const target_positions = area.filter(p => battle_grid.is_terrain_occupied(p))
            return battle_grid.get_creatures_in_positions(target_positions)
        }

        available_interaction.set_available_interactions({
            type: INTERACTION_TYPE.SELECT_AREA,
            target_label,
            clickable,
            get_area_for_position,
            get_targets_for_position,
            get_attack_hit_chance_against,
        })
    } else if (instruction.target_type === "terrain") {

        available_interaction.set_available_interactions({
            type: INTERACTION_TYPE.SELECT_TERRAIN,
            target_label,
            clickable,
        })
    } else if (instruction.target_type === "creature" || instruction.target_type === "enemy" || instruction.target_type === "ally") {
        const get_target_for_position = (position: Position): Creature => {
            assert_position_is_clickable({position, clickable})

            return battle_grid.get_creature_by_position(position)
        }

        available_interaction.set_available_interactions({
            type: INTERACTION_TYPE.SELECT_CREATURE,
            target_label,
            clickable,
            get_target_for_position,
            get_attack_hit_chance_against,
        })
    } else {
        assert_unreachable(`instruction not valid: targeting_type '${instruction.targeting_type}' target_type '${instruction.target_type}'`)
    }
}

const is_path_selection_targeting_type = (instruction: InstructionSelectTarget): instruction is InstructionSelectTargetMovement | InstructionSelectTargetPush => {
    return instruction.targeting_type === "movement" || instruction.targeting_type === "push"
}

const assert_position_is_clickable = ({position, clickable}: {
    position: Position,
    clickable: Array<Position>
}) => {
    assert_is_true(clickable.some(target => positions_share_surface(target, position)))
}

export type AttackSuccessChance = { attack: number, defense: number, chance: number }