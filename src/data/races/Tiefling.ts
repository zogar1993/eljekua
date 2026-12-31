import {SKILLS} from "core/character_sheet/skills";
import type {Position} from "core/battlegrid/Position";
import type {CreatureRuleGainAttackBonusDefinition, CreatureRuleGainResistanceDefinition, PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";
import {RACES} from "data/races/race_codes";
import type {Race} from "data/races/Race";

const TIEFLING_POSITION = {x: 0, y: 0, footprint: 1} as const
const ENEMY_ALPHA_POSITION = {x: 1, y: 0, footprint: 1} as const
const ENEMY_BRAVO_POSITION = {x: 0, y: 1, footprint: 1} as const

const tiefling_owner = {
    name: "tiefling",
    role: "owner" as const,
    position: TIEFLING_POSITION,
    team: 1,
    hp_max: 20,
    hp_current: 10,
} as const

const enemy_with_basic_attack = (name: string, position: Position) => ({
    name,
    position,
    team: 2,
    include_basic_attacks: true,
})

const enemy_attacks_tiefling = (attacker: string) => [
    {step: "select_option" as const, creature: attacker, option: "Melee Basic Attack"},
    {step: "select_target" as const, creature: attacker, target: "tiefling"},
    {step: "select_hit" as const, creature: attacker, target: "tiefling", hit_status: HIT_STATUS.HIT},
]

const tiefling_fire_resistance: CreatureRuleGainResistanceDefinition = {
    type: "gain_resistance",
    value: "$add(5, $half_level(status_bearer))",
    against_damage_types: ["fire"],
}

const tiefling_bloodhunt: CreatureRuleGainAttackBonusDefinition = {
    type: "gain_attack_bonus",
    value: 1,
    conditions: ["$is_bloodied(defender)"],
}

export const infernal_wrath: PowerDefinition = {
    name: "Infernal Wrath",
    description: "You call upon the hellfire burning in your soul to punish your enemy.",
    type: {
        action: "free",
        cooldown: "encounter",
        attack: false,
    },
    interception: {
        type: "reaction",
        intercepts: ["on_being_hit"],
        conditions: [
            "$are_enemies(trigger_activator, trigger_owner)",
            "$is_lower_or_equal($distance(trigger_activator, trigger_owner), 10)",
        ],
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
    tests: [
        {
            name: "enemy attacks, infernal wrath is activated, other enemy attacks, the encounter trigger is already spent it does not trigger again",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                tiefling_owner,
                enemy_with_basic_attack("enemy_alpha", ENEMY_ALPHA_POSITION),
                enemy_with_basic_attack("enemy_bravo", ENEMY_BRAVO_POSITION),
            ],
            steps: [
                {step: "start_battle"},
                {step: "set_turn", creature: "enemy_alpha"},
                ...enemy_attacks_tiefling("enemy_alpha"),
                {step: "select_option", creature: "tiefling", option: "Infernal Wrath"},
                {step: "set_turn", creature: "enemy_bravo"},
                ...enemy_attacks_tiefling("enemy_bravo"),
            ],
            assertions: [
                {assert: "options_exclude", options: ["Infernal Wrath"]},
            ],
        },
        {
            name: "enemy attacks, infernal wrath is ignored, other enemy attacks, infernal wrath triggers again since it was not spent on the first attack",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                tiefling_owner,
                enemy_with_basic_attack("enemy_alpha", ENEMY_ALPHA_POSITION),
                enemy_with_basic_attack("enemy_bravo", ENEMY_BRAVO_POSITION),
            ],
            steps: [
                {step: "start_battle"},
                {step: "set_turn", creature: "enemy_alpha"},
                ...enemy_attacks_tiefling("enemy_alpha"),
                {step: "select_option", creature: "tiefling", option: "Ignore"},
                {step: "set_turn", creature: "enemy_bravo"},
                ...enemy_attacks_tiefling("enemy_bravo"),
            ],
            assertions: [
                {assert: "can_select_option", option: "Infernal Wrath"},
            ],
        },
    ],
}

export const tiefling: Race = {
    code: RACES.TIEFLING,
    name: "Tiefling",
    description: "Cursed heirs of a shattered empire who live in the shadows, but do not fear the dark.",
    ability_score_increases: "+2 Charisma; +2 Constitution or +2 Intelligence",
    size: "medium",
    speed: 6,
    vision: "Low-light",
    languages: ["Common"],
    skill_bonuses: {
        [SKILLS.BLUFF]: 2,
        [SKILLS.STEALTH]: 2,
    },
    powers: [infernal_wrath],
    constant_rules: [tiefling_fire_resistance, tiefling_bloodhunt],
}