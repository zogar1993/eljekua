import {assert_is_included} from "stdlib/assert";
import type {Race} from "data/races/Race";
import {tiefling} from "data/races/Tiefling";
import {RACE_CODES, type RaceCode} from "data/races/race_codes";

const PLAYABLE_RACES: Record<RaceCode, Race> = {
    tiefling,
}

export const get_race = (code: RaceCode): Race => {
    assert_is_included(code, RACE_CODES)
    return PLAYABLE_RACES[code]
}