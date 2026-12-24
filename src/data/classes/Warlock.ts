import {SKILLS} from "core/character_sheet/skills";
import {CLASSES} from "data/classes/class_codes";
import type {CharacterClass} from "data/classes/Class";

export const warlock: CharacterClass = {
    code: CLASSES.WARLOCK,
    name: "Warlock",
    role: "Striker",
    role_description:
        "Your attack powers are highly damaging and often weaken or hamper the target in some way. "
        + "You can elude attacks by flying, teleporting, or turning invisible.",
    power_source: "Arcane",
    power_source_description:
        "You gain your magical power from a pact you forge with a powerful, supernatural force or an unnamed entity.",
    key_abilities: ["cha", "con", "int"],
    armor_proficiencies: ["cloth", "leather"],
    weapon_proficiencies: ["simple_melee", "simple_ranged"],
    implements: ["rods", "wands"],
    defense_bonuses: {
        reflex: 1,
        will: 1,
    },
    hit_points_at_first_level: {
        base: 12,
        plus_attribute_score: "con",
    },
    hit_points_per_level_gained: 5,
    healing_surges_per_day: {
        base: 6,
        plus_attribute_modifier: "con",
    },
    trained_skills_at_first_level: 4,
    class_skills: [
        SKILLS.ARCANA,
        SKILLS.BLUFF,
        SKILLS.HISTORY,
        SKILLS.INSIGHT,
        SKILLS.INTIMIDATE,
        SKILLS.RELIGION,
        SKILLS.STREETWISE,
        SKILLS.THIEVERY,
    ],
}