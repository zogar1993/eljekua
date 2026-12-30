import type {CreatureRule} from "core/battlegrid/creatures/creature_rule";
import {compile_creature_rule} from "core/compiler/compile_creature_rule";
import {get_race} from "data/races/get_race";
import type {RaceCode} from "data/races/race_codes";

export const resolve_playable_race_constant_rules = (code: RaceCode): Array<CreatureRule> => {
    const race = get_race(code)
    return race.constant_rules.map(compile_creature_rule)
}