import {cast_attack_rolls, cast_number} from "core/game_state/GameQueries";
import type {Creature} from "core/battlegrid/creatures/Creature";
import type {HitStatus} from "core/virtual_machine/expressions/constants/HitStatus";
import type {Expr} from "core/virtual_machine/expressions/types";
import {assert} from "stdlib/assert";

export const get_attack_roll_entries = (expr: Expr): Array<[Creature, HitStatus]> =>
    [...cast_attack_rolls(expr).entries()]

export const get_attack_roll_entry_at = (expr: Expr, index_expr: Expr): [Creature, HitStatus] => {
    const index = cast_number(index_expr)
    const entries = get_attack_roll_entries(expr)
    assert(index >= 0 && index < entries.length, () => `hit_status index ${index} is out of bounds`)
    return entries[index]!
}