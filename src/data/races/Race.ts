import type {Size} from "core/battlegrid/creatures/SIZES";
import type {SkillCode} from "core/character_sheet/skills";
import type {CreatureRuleDefinition, PowerDefinition} from "core/types";
import type {RaceCode} from "data/races/race_codes";

export type Race = {
    code: RaceCode
    name: string
    description: string
    ability_score_increases: string
    size: Size
    speed: number
    vision: string
    languages: Array<string>
    skill_bonuses: Partial<Record<SkillCode, number>>
    powers: Array<PowerDefinition>
    constant_rules: Array<CreatureRuleDefinition>
}