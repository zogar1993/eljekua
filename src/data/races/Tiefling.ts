import {SKILLS} from "core/character_sheet/skills";
import type {IRCreatureRuleGainAttackBonus, IRCreatureRuleGainResistance, IRPower} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {RACES} from "data/races/race_codes";
import type {Race} from "data/races/Race";

const tiefling_fire_resistance: IRCreatureRuleGainResistance = {
    type: "gain_resistance",
    value: "$add(5, $half_level(status_bearer))",
    against_damage_types: ["fire"],
}

const tiefling_bloodhunt: IRCreatureRuleGainAttackBonus = {
    type: "gain_attack_bonus",
    value: 1,
    conditions: ["$is_bloodied(defender)"],
}

const infernal_wrath: IRPower = {
    name: "Infernal Wrath",
    description: "You call upon the hellfire burning in your soul to punish your enemy.",
    type: {
        action: "free",
        cooldown: "encounter",
        attack: false,
    },
    targeting: {
        targeting_type: "custom",
        targets: "trigger_activator",
        target_type: "enemy",
    },
    damage: {
        lvl_1: '$add({1d6}, $max($attr_mod(owner, "int"), $attr_mod(owner, "cha")))',
        lvl_11: '$add({2d6}, $max($attr_mod(owner, "int"), $attr_mod(owner, "cha")))',
        lvl_21: '$add({3d6}, $max($attr_mod(owner, "int"), $attr_mod(owner, "cha")))',
    },
    effect: [
        {
            type: INSTRUCTION_TYPE.APPLY_DAMAGE,
            value: "primary_damage",
            target_label: "primary_target",
            damage_types: ["fire"],
        },
    ],
}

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
            name: "Infernal Wrath",
            description: "You have the infernal wrath power.",
        },
    ],
    powers: [infernal_wrath],
    constant_rules: [tiefling_fire_resistance, tiefling_bloodhunt],
}