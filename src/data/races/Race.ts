import type {Size} from "core/battlegrid/creatures/SIZES";
import type {SkillCode} from "core/character_sheet/skills";
import type {IRCreatureRule, IRModifier, IRPower} from "core/types";
import type {RaceCode} from "data/races/race_codes";

export type RaceRacialTrait = {
    name: string
    description: string
}

export type Race = {
    code: RaceCode
    name: string
    description: string
    average_height: string
    average_weight: string
    ability_score_increases: string
    size: Size
    speed: number
    vision: string
    languages: Array<string>
    skill_bonuses: Partial<Record<SkillCode, number>>
    racial_traits: Array<RaceRacialTrait>
    powers: Array<IRPower>
    constant_rules: Array<IRCreatureRule>
    modifiers?: Array<IRModifier>
}