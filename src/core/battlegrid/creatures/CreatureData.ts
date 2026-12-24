import type {Position} from "core/battlegrid/Position";
import type {Power} from "core/expressions/parser/transform_power_ir_into_vm_representation";
import type {AttributeCode} from "core/character_sheet/attributes";
import type {SkillCode} from "core/character_sheet/skills";
import type {Size} from "core/battlegrid/creatures/SIZES";
import type {CreatureRule} from "core/battlegrid/creatures/creature_rule";
import type {Modifier} from "core/battlegrid/creatures/Modifier";
import type {ClassCode} from "data/classes/class_codes";
import type {RaceCode} from "data/races/race_codes";

export type CreatureData = {
    name: string
    template: string | null
    level: number
    size: Size
    attributes: Record<AttributeCode, number>
    trained_skills: Array<SkillCode>
    skills: Partial<Record<SkillCode, number>>
    position: Position
    image: string
    speed: number
    hp_current: number
    hp_max: number
    team: number | null
    race: string | null
    playable_race: RaceCode | null
    character_class: ClassCode | null
    archetypes: Array<string>
    constant_rules: Array<CreatureRule>
    modifiers: Array<Modifier>
    languages: Array<string>
    powers: Array<Power>
    initiative_modifier: number | null
}
