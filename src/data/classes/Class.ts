import type {AttributeCode} from "core/character_sheet/attributes";
import type {DefenseCode} from "core/character_sheet/get_creature_defense";
import type {SkillCode} from "core/character_sheet/skills";
import type {ClassCode} from "data/classes/class_codes";

export type CharacterClass = {
    code: ClassCode
    name: string
    role: string
    role_description: string
    power_source: string
    power_source_description: string
    key_abilities: Array<AttributeCode>
    armor_proficiencies: Array<string>
    weapon_proficiencies: Array<string>
    implements: Array<string>
    defense_bonuses: Partial<Record<DefenseCode, number>>
    hit_points_at_first_level: {
        base: number
        plus_attribute_score: Extract<AttributeCode, "con">
    }
    hit_points_per_level_gained: number
    healing_surges_per_day: {
        base: number
        plus_attribute_modifier: Extract<AttributeCode, "con">
    }
    trained_skills_at_first_level: number
    class_skills: Array<SkillCode>
}