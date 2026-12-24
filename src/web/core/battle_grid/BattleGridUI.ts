import {create_battle_grid_visual} from "web/core/battle_grid/BattleGridVisual";
import type {SquareVisual} from "web/core/battle_grid/squares/SquareVisual";
import {create_visual_square} from "web/core/battle_grid/squares/SquareVisual";
import type {Position, PositionFootprintOne} from "core/battlegrid/Position";
import {transform_position_to_f1} from "core/battlegrid/Position";
import type {SquareHighlight} from "web/core/battle_grid/squares/SquareHighlight";
import {SQUARE_HIGHLIGHT} from "web/core/battle_grid/squares/SquareHighlight";
import {
    get_position_by_coordinate,
    nullable_positions_equal
} from "web/core/battle_grid/coordinates/ClickableCoordinate";
import type {GameEvents} from "core/events/GameEvents";
import type {Creature} from "core/battlegrid/creatures/Creature";
import type {CreatureVisual} from "web/core/creature/CreatureVisual";
import {create_visual_creature} from "web/core/creature/CreatureVisual";
import {AnimationQueue} from "web/core/animation_queue/AnimationQueue";
import type {InstructionLoop} from "core/instruction_loop";
import {
    type Interaction,
    INTERACTION_NONE,
    INTERACTION_TYPE,
    type InteractionsSelectArea,
    type InteractionsSelectCreature,
    type InteractionsSelectPath,
    type InteractionsSelectTerrain,
} from "core/interactions/Interactions";
import {assert_is_not_undefined} from "stdlib/assert";
import type {GameState} from "core/game_state/GameState";

export const initialize_battle_grid_ui = ({
                                              game_state,
                                              game_events,
                                              game_input
                                          }: {
    game_state: GameState,
    game_events: GameEvents,
    game_input: InstructionLoop
}) => {
    const {battle_grid, creatures} = game_state
    const {size} = battle_grid
    const creature_visuals = new Map<Creature, CreatureVisual>()
    const click_overlay = create_battle_grid_visual({width: size.x, height: size.y})
    const board = battle_grid.get_board().map((row, y) => row.map((_, x) => create_visual_square({x, y})))

    const sync_structures = () => {
        battle_grid.get_board().forEach((row, y) =>
            row.forEach((cell, x) => board[y][x].set_structure(cell.structure)),
        )
    }
    sync_structures()

    const highlighted: Record<SquareHighlight, Set<SquareVisual>> = {
        [SQUARE_HIGHLIGHT.SELECTED]: new Set<SquareVisual>(),
        [SQUARE_HIGHLIGHT.AREA]: new Set<SquareVisual>(),
        [SQUARE_HIGHLIGHT.PATH]: new Set<SquareVisual>(),
        [SQUARE_HIGHLIGHT.CLICKABLE]: new Set<SquareVisual>()
    }
    const hovered = new Set<SquareVisual>()

    const get_creature_visual = (creature: Creature) => {
        const visual = creature_visuals.get(creature)
        assert_is_not_undefined(visual)
        return visual
    }

    const get_square = ({x, y}: PositionFootprintOne) => {
        if (x < 0 || x >= size.x || y < 0 || y >= size.y)
            throw (`position {x:${x}, y:${y}} is out of the battle grid dimensions (width:${size.x}, height:${size.y})`)
        return board[y][x]
    }

    const get_squares = (position: Position) => {
        return transform_position_to_f1(position).map(p => get_square(p))
    }

    const set_highlights = ({positions, highlight}: { positions: Array<Position>, highlight: SquareHighlight }) => {
        const squares = positions.flatMap(position => get_squares(position))
        squares.forEach(square => square.set_highlight(highlight))
        squares.forEach(square => highlighted[highlight].add(square))
    }

    const switch_highlights = ({from, to}: { from: SquareHighlight, to: SquareHighlight }) => {
        highlighted[from].forEach(square => square.set_highlight(to))
        highlighted[from].forEach(square => highlighted[to].add(square))
        highlighted[from].clear()
    }

    const clear_highlights = ({highlight}: { highlight: SquareHighlight }) => {
        const squares = highlighted[highlight]
        squares.forEach(square => square.set_highlight(null))
        squares.clear()
    }

    const set_hovers = ({positions}: { positions: Array<Position> }) => {
        const squares = positions.flatMap(position => get_squares(position))
        squares.forEach(square => square.set_interaction_status("hover"))
        squares.forEach(square => hovered.add(square))
    }

    const clear_hovers = () => {
        hovered.forEach(square => square.set_interaction_status("none"))
        hovered.clear()
    }

    const clear_attack_success_chances = () => {
        for (const creature of creatures.get_all())
            get_creature_visual(creature).remove_hit_chance()
    }

    const show_attack_success_chances_for_creature = (
        interactions: InteractionsSelectCreature,
        position: Position,
    ) => {
        clear_attack_success_chances()

        const targets = [interactions.get_target_for_position(position)]

        for (const creature of targets) {
            const hit_chance = interactions.get_attack_hit_chance_against(creature)
            if (hit_chance === null) return;
            get_creature_visual(creature).display_hit_chance(hit_chance)
        }
    }

    const show_attack_success_chances_for_area = (
        interactions: InteractionsSelectArea,
        center: PositionFootprintOne,
    ) => {
        clear_attack_success_chances()

        const targets = interactions.get_targets_for_position(center)

        for (const creature of targets) {
            const hit_chance = interactions.get_attack_hit_chance_against(creature)
            if (hit_chance === null) return;
            get_creature_visual(creature).display_hit_chance(hit_chance)
        }
    }

    const clear_visual_selection = () => {
        clear_highlights({highlight: SQUARE_HIGHLIGHT.CLICKABLE})
        clear_highlights({highlight: SQUARE_HIGHLIGHT.PATH})
        clear_highlights({highlight: SQUARE_HIGHLIGHT.AREA})
        clear_highlights({highlight: SQUARE_HIGHLIGHT.SELECTED})
        clear_attack_success_chances()
    }

    let latest_position: Position | null = null
    let current_interaction: Interaction = INTERACTION_NONE

    click_overlay.addOnMouseMoveHandler(coordinate => {
        const interactions = current_interaction

        if (!is_click_coordinate_interaction(interactions)) return

        // If outside the clickable positions, then returns null.
        // There is math involved in checking what the most likely target is,
        // which makes sense particularly whenever the click position is not footprint 1.
        const position = coordinate && get_position_by_coordinate({positions: interactions.clickable, coordinate})

        if (nullable_positions_equal(latest_position, position)) return
        latest_position = position

        switch_highlights({from: SQUARE_HIGHLIGHT.PATH, to: SQUARE_HIGHLIGHT.CLICKABLE})
        switch_highlights({from: SQUARE_HIGHLIGHT.AREA, to: SQUARE_HIGHLIGHT.CLICKABLE})
        clear_hovers()

        if (position === null) {
            clear_attack_success_chances()
            return
        }

        if (interactions.type === INTERACTION_TYPE.SELECT_PATH) {
            const path = interactions.get_path_to_destination(position)
            set_highlights({positions: path, highlight: SQUARE_HIGHLIGHT.PATH})
        } else if (interactions.type === INTERACTION_TYPE.SELECT_AREA) {
            const center = get_position_by_coordinate({positions: interactions.clickable, coordinate: coordinate!})
            if (center === null) return
            const area = interactions.get_area_for_position(center)
            set_highlights({positions: area, highlight: SQUARE_HIGHLIGHT.AREA})
            show_attack_success_chances_for_area(interactions, center)
        } else if (interactions.type === INTERACTION_TYPE.SELECT_CREATURE) {
            show_attack_success_chances_for_creature(interactions, position)
        }
        set_hovers({positions: transform_position_to_f1(position)})
    })

    click_overlay.addOnClickHandler(coordinate => {
        const interactions = current_interaction
        if (!is_click_coordinate_interaction(interactions)) return

        switch (interactions.type) {
            case INTERACTION_TYPE.SELECT_PATH: {
                const position = get_position_by_coordinate({coordinate, positions: interactions.clickable})
                if (position === null) return
                const path = interactions.get_path_to_destination(position)
                game_input.select({type: INTERACTION_TYPE.SELECT_PATH, path})
                break
            }
            case INTERACTION_TYPE.SELECT_CREATURE: {
                const position = get_position_by_coordinate({coordinate, positions: interactions.clickable})
                if (position === null) return
                const creature = interactions.get_target_for_position(position)
                game_input.select({type: INTERACTION_TYPE.SELECT_CREATURE, creature_id: creature.id})
                break
            }
            case INTERACTION_TYPE.SELECT_AREA: {
                const center = get_position_by_coordinate({coordinate, positions: interactions.clickable})
                if (center === null) return
                game_input.select({type: INTERACTION_TYPE.SELECT_AREA, center})
                break
            }
            case INTERACTION_TYPE.SELECT_TERRAIN: {
                const position = get_position_by_coordinate({coordinate, positions: interactions.clickable})
                if (position === null) return
                game_input.select({type: INTERACTION_TYPE.SELECT_TERRAIN, position})
                break
            }
        }
    })

    const update_creature_action_dots = (creature: Creature) => {
        get_creature_visual(creature).set_available_actions(creature.available_actions)
    }

    game_events.on_creature_added_to_game.add_handler((creature) => {
        creature_visuals.set(creature, create_visual_creature(creature))
        update_creature_action_dots(creature)
    })

    game_events.on_creature_available_actions_changed.add_handler(update_creature_action_dots)

    game_events.on_creature_moved.add_handler(({creature, position, movement_type}) => {
        const visual = get_creature_visual(creature)

        switch (movement_type) {
            case "move":
                AnimationQueue.add_animation(() => visual.move_one_square(position))
                break
            case "push":
            case "pull":
                AnimationQueue.add_animation(() => visual.push_to(position))
                break
        }
    })

    game_events.on_creature_received_damage.add_handler(({creature, damage}) => {
        const visual = get_creature_visual(creature)

        AnimationQueue.add_animation(() => visual.receive_damage({hp: creature.data.hp_current, damage: damage.value}))
    })

    game_events.on_creature_missed.add_handler((creature) => {
        const visual = get_creature_visual(creature)

        AnimationQueue.add_animation(visual.display_miss)
    })

    game_events.on_available_interactions_changed.add_handler(interaction => {
        current_interaction = interaction

        if (interaction.type === INTERACTION_TYPE.NONE) {
            clear_visual_selection()
            return
        }

        clear_attack_success_chances()
        set_highlights({positions: [interaction.creature.data.position], highlight: SQUARE_HIGHLIGHT.SELECTED})

        if (is_click_coordinate_interaction(interaction))
            set_highlights({positions: interaction.clickable, highlight: SQUARE_HIGHLIGHT.CLICKABLE})
    })

    return {
        click_overlay,
        board,
        sync_structures,
    }
}

type InteractionClickCoordinate =
    InteractionsSelectTerrain
    | InteractionsSelectCreature
    | InteractionsSelectPath
    | InteractionsSelectArea
const CLICK_COORDINATE_INTERACTIONS: Array<Interaction["type"]> = [
    INTERACTION_TYPE.SELECT_TERRAIN,
    INTERACTION_TYPE.SELECT_CREATURE,
    INTERACTION_TYPE.SELECT_PATH,
    INTERACTION_TYPE.SELECT_AREA,
]

const is_click_coordinate_interaction = (interaction: Interaction): interaction is InteractionClickCoordinate => {
    return CLICK_COORDINATE_INTERACTIONS.includes(interaction.type)
}
