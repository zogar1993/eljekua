import {LINE_TYPE, type BattleGrid} from "core/battlegrid/BattleGrid";
import {create_line_trace_grid} from "core/battlegrid/create_line_trace_grid";
import type {Creature} from "core/battlegrid/creatures/Creature";
import type {Position, PositionFootprintOne} from "core/battlegrid/Position";
import {positions_equal_footprint_one, transform_position_to_f1} from "core/battlegrid/Position";

//TODO check if we can do close blast better
export type CloseBlastPlacement = {
    origin: PositionFootprintOne
    area: Array<PositionFootprintOne>
}

export const get_close_blast_top_left = ({
                                             origin,
                                             target_hint,
                                             size,
                                         }: {
    origin: PositionFootprintOne,
    target_hint: PositionFootprintOne,
    size: number,
}): { bx: number, by: number } => {
    const dx = Math.sign(target_hint.x - origin.x)
    const dy = Math.sign(target_hint.y - origin.y)

    if (dx !== 0 && dy !== 0)
        return {
            bx: dx > 0 ? origin.x : origin.x - size + 1,
            by: dy > 0 ? origin.y + 1 : origin.y - size,
        }

    const bx = dx > 0
        ? origin.x + 1
        : dx < 0
            ? origin.x - size
            : origin.x - Math.floor((size - 1) / 2)

    const by = dy > 0
        ? origin.y + 1
        : dy < 0
            ? origin.y - size
            : origin.y - Math.floor((size - 1) / 2)

    return {bx, by}
}

export const collect_close_blast_squares = ({
                                                bx,
                                                by,
                                                size,
                                                battle_grid,
                                            }: {
    bx: number,
    by: number,
    size: number,
    battle_grid: BattleGrid,
}): Array<PositionFootprintOne> => {
    const squares: Array<PositionFootprintOne> = []

    for (let x = bx; x < bx + size; x++)
        for (let y = by; y < by + size; y++)
            if (x >= 0 && x < battle_grid.size.x && y >= 0 && y < battle_grid.size.y)
                squares.push({x, y, footprint: 1})

    return squares
}

export const is_valid_close_blast_placement = ({
                                                   origin,
                                                   bx,
                                                   by,
                                                   size,
                                                   battle_grid,
                                               }: {
    origin: PositionFootprintOne,
    bx: number,
    by: number,
    size: number,
    battle_grid: BattleGrid,
}): boolean => {
    if (origin.x >= bx && origin.x < bx + size && origin.y >= by && origin.y < by + size)
        return false

    const shares_edge_with_origin =
        (origin.x === bx - 1 && origin.y >= by && origin.y < by + size) ||
        (origin.x === bx + size && origin.y >= by && origin.y < by + size) ||
        (origin.y === by - 1 && origin.x >= bx && origin.x < bx + size) ||
        (origin.y === by + size && origin.x >= bx && origin.x < bx + size)

    if (!shares_edge_with_origin)
        return false

    return collect_close_blast_squares({bx, by, size, battle_grid}).length === size * size
}

export const get_close_blast_area = ({
                                         origin,
                                         target_hint,
                                         size,
                                         battle_grid,
                                     }: {
    origin: PositionFootprintOne,
    target_hint: PositionFootprintOne,
    size: number,
    battle_grid: BattleGrid,
}): Array<PositionFootprintOne> => {
    const {bx, by} = get_close_blast_top_left({origin, target_hint, size})

    if (!is_valid_close_blast_placement({origin, bx, by, size, battle_grid}))
        return []

    return collect_close_blast_squares({bx, by, size, battle_grid})
}

export const resolve_close_blast_from_target_hint = ({
                                                           owner_positions,
                                                           target_hint,
                                                           size,
                                                           battle_grid,
                                                       }: {
    owner_positions: Array<PositionFootprintOne>,
    target_hint: PositionFootprintOne,
    size: number,
    battle_grid: BattleGrid,
}): CloseBlastPlacement | null => {
    let best: CloseBlastPlacement | null = null
    let best_distance = Infinity

    for (const origin of owner_positions) {
        const area = get_close_blast_area({origin, target_hint, size, battle_grid})
        if (!area.some(position => positions_equal_footprint_one(position, target_hint)))
            continue

        const distance = Math.max(Math.abs(origin.x - target_hint.x), Math.abs(origin.y - target_hint.y))
        if (distance < best_distance) {
            best_distance = distance
            best = {origin, area}
        }
    }

    return best
}

export const resolve_close_blast_for_target_hint = ({
                                                        owner_position,
                                                        target_hint,
                                                        size,
                                                        battle_grid,
                                                    }: {
    owner_position: Position,
    target_hint: PositionFootprintOne,
    size: number,
    battle_grid: BattleGrid,
}): CloseBlastPlacement | null =>
    resolve_close_blast_from_target_hint({
        owner_positions: transform_position_to_f1(owner_position),
        target_hint,
        size,
        battle_grid,
    })

export const get_close_blast_targets_for_target_hint = ({
                                                            owner_position,
                                                            target_hint,
                                                            size,
                                                            battle_grid,
                                                        }: {
    owner_position: Position,
    target_hint: PositionFootprintOne,
    size: number,
    battle_grid: BattleGrid,
}): Array<Creature> => {
    const placement = resolve_close_blast_for_target_hint({owner_position, target_hint, size, battle_grid})
    if (placement === null)
        return []

    const trace_grid = create_line_trace_grid({
        battle_grid,
        orig: placement.origin,
        line_type: LINE_TYPE.EFFECT,
    })

    const target_positions = placement.area.filter(position =>
        battle_grid.is_terrain_occupied(position) &&
        trace_grid[position.y][position.x],
    )

    return battle_grid.get_creatures_in_positions(target_positions)
}