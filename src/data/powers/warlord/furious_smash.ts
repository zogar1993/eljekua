import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";

const WARLORD_POSITION = {x: 1, y: 1, footprint: 1} as const
const ENEMY_POSITION = {x: 2, y: 1, footprint: 1} as const
const ALLY_ADJACENT_TO_TARGET_POSITION = {x: 3, y: 1, footprint: 1} as const
const ALLY_ADJACENT_TO_OWNER_POSITION = {x: 1, y: 0, footprint: 1} as const

const hit_enemy_setup = [
    {step: "start_battle" as const},
    {step: "set_turn" as const, creature: "warlord"},
    {step: "select_option" as const, creature: "warlord", option: "Furious Smash"},
    {step: "select_target" as const, creature: "warlord", target: "enemy"},
    {step: "select_hit" as const, creature: "warlord", target: "enemy", hit_status: HIT_STATUS.HIT},
]

const ally_attacks_enemy = [
    {step: "select_option" as const, creature: "ally", option: "Melee Basic Attack"},
    {step: "select_target" as const, creature: "ally", target: "enemy"},
    {step: "select_hit" as const, creature: "ally", target: "enemy", hit_status: HIT_STATUS.HIT},
]

const ally_attacks_enemy_miss = [
    {step: "select_option" as const, creature: "ally", option: "Melee Basic Attack"},
    {step: "select_target" as const, creature: "ally", target: "enemy"},
    {step: "select_hit" as const, creature: "ally", target: "enemy", hit_status: HIT_STATUS.MISS},
]

/** After warlord smash (2 damage), ally melee 1W+STR (22) without CHA damage bonus */
const ENEMY_HP_AFTER_MISS_THEN_ALLY_HIT_WITHOUT_DAMAGE_BONUS = -14

export const power: PowerDefinition = {
    name: "Furious Smash",
    class: "Warlord",
    level: 1,
    description: "You deliver a smashing blow to a foe that gets its attention more than harms it, encouraging an ally to hit the enemy where it hurts.",
    keywords: ["Martial", "Weapon"],
    type: {
        action: "standard",
        cooldown: "at-will",
        attack: true,
    },
    targeting: {
        targeting_type: "melee_weapon",
        target_type: "creature",
        amount: 1,
    },
    damage: '$attr_mod(owner, "str")',
    roll: {
        attack: "str",
        defense: "fortitude",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target",
            },
            {
                type: INSTRUCTION_TYPE.SELECT_TARGET,
                targeting_type: "custom",
                target_type: "ally",
                target_label: "buffed_ally",
                targets: "$union($adjacent_creatures(owner), $adjacent_creatures(primary_target))",
            },
            {
                type: INSTRUCTION_TYPE.APPLY_STATUS,
                target_label: "buffed_ally",
                duration: ["until_end_of_your_next_turn", "until_your_next_attack_roll_against_target"],
                variables: {afflicted_creature: "primary_target"},
                conditions: ["$includes(afflicted_creature, defender)"],
                status: {
                    type: "gain_attack_bonus",
                    value: '$attr_mod(status_author, "cha")',
                },
            },
            {
                type: INSTRUCTION_TYPE.APPLY_STATUS,
                target_label: "buffed_ally",
                duration: ["until_end_of_your_next_turn", "until_your_next_attack_roll_against_target"],
                variables: {afflicted_creature: "primary_target"},
                conditions: ["$includes(afflicted_creature, defender)"],
                status: {
                    type: "gain_damage_roll_bonus",
                    value: '$attr_mod(status_author, "cha")',
                },
            },
        ],
    },
    tests: [
        {
            name: "can choose an ally adjacent to the target",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "warlord", role: "owner" as const, position: WARLORD_POSITION, team: 1},
                {name: "ally", position: ALLY_ADJACENT_TO_TARGET_POSITION, team: 1},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
            ],
            steps: [
                ...hit_enemy_setup,
                {step: "select_option", creature: "warlord", option: "End turn"},
            ],
            assertions: [
                {assert: "status_count", creature: "ally", rule_type: "gain_attack_bonus", count: 1},
                {assert: "status_count", creature: "ally", rule_type: "gain_damage_roll_bonus", count: 1},
            ],
        },
        {
            name: "can choose an ally adjacent to the warlord",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "warlord", role: "owner" as const, position: WARLORD_POSITION, team: 1},
                {name: "ally", position: ALLY_ADJACENT_TO_OWNER_POSITION, team: 1},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
            ],
            steps: [
                ...hit_enemy_setup,
                {step: "select_option", creature: "warlord", option: "End turn"},
            ],
            assertions: [
                {assert: "status_count", creature: "ally", rule_type: "gain_attack_bonus", count: 1},
                {assert: "status_count", creature: "ally", rule_type: "gain_damage_roll_bonus", count: 1},
            ],
        },
        {
            name: "consumes damage bonus on a miss so a later hit does not deal extra damage",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "warlord", role: "owner" as const, position: WARLORD_POSITION, team: 1},
                {name: "ally", position: ALLY_ADJACENT_TO_TARGET_POSITION, team: 1},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
            ],
            steps: [
                ...hit_enemy_setup,
                {step: "select_option", creature: "warlord", option: "End turn"},
                {step: "set_turn", creature: "ally"},
                ...ally_attacks_enemy_miss,
                {step: "grant_actions", creature: "ally", actions: ["standard"]},
                ...ally_attacks_enemy,
                {step: "select_option", creature: "ally", option: "End turn"},
            ],
            assertions: [
                {assert: "hp", creature: "enemy", hp_current: ENEMY_HP_AFTER_MISS_THEN_ALLY_HIT_WITHOUT_DAMAGE_BONUS},
                {assert: "status_count", creature: "ally", rule_type: "gain_damage_roll_bonus", count: 0},
            ],
        },
        {
            name: "consumes the bonuses on the ally's next attack against the target",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "warlord", role: "owner" as const, position: WARLORD_POSITION, team: 1},
                {name: "ally", position: ALLY_ADJACENT_TO_TARGET_POSITION, team: 1},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
            ],
            steps: [
                ...hit_enemy_setup,
                {step: "select_option", creature: "warlord", option: "End turn"},
                {step: "set_turn", creature: "ally"},
                ...ally_attacks_enemy,
                {step: "select_option", creature: "ally", option: "End turn"},
            ],
            assertions: [
                {assert: "status_count", creature: "ally", rule_type: "gain_damage_roll_bonus", count: 0},
            ],
        },
    ],
}