import {SKILLS} from "core/character_sheet/skills";
import {power as infernal_wrath} from "data/races/infernal_wrath";
import {RACES} from "data/races/race_codes";
import type {Race} from "data/races/Race";

export const tiefling: Race = {
    code: RACES.TIEFLING,
    name: "Tiefling",
    description: "Cursed heirs of a shattered empire who live in the shadows, but do not fear the dark.",
    average_height: "5'6\"–6'2\"",
    average_weight: "140–230 lb.",
    ability_score_increases: "+2 Charisma; +2 Constitution or +2 Intelligence",
    size: "medium",
    speed: 6,
    vision: "Low-light",
    languages: ["Common"],
    skill_bonuses: {
        [SKILLS.BLUFF]: 2,
        [SKILLS.STEALTH]: 2,
    },
    racial_traits: [
        {
            name: "Bloodhunt",
            description: "You gain a +1 racial bonus to attack rolls against bloodied enemies.",
        },
        {
            name: "Fire Resistance",
            description: "You have fire resistance equal to 5 + one-half your level.",
        },
        {
            name: "Infernal Wrath",
            description: "You have the infernal wrath power.",
        },
    ],
    powers: [infernal_wrath],
    constant_rules: [],
}