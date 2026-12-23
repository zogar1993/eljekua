import type {IRPower} from "core/types";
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

export const power: IRPower = {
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
                targeting_type: "line_of_sight",
                target_type: "ally",
                amount: 1,
                target_label: "buffed_ally",
                conditions: [
                    `$or($includes($adjacent_creatures(owner), filter_creature), $includes($adjacent_creatures(primary_target), filter_creature))`,
                ],
            },
            {
                type: INSTRUCTION_TYPE.APPLY_STATUS,
                target_label: "buffed_ally",
                duration: ["until_end_of_your_next_turn", "until_your_next_attack_roll_against_target"],
                variables: {afflicted_creature: "primary_target"},
                conditions: ["$includes(afflicted_creature, defender)"],
                status: {
                    type: "gain_attack_bonus",
                    value: '$attr_mod(owner, "cha")',
                },
            },
            {
                type: INSTRUCTION_TYPE.APPLY_STATUS,
                target_label: "buffed_ally",
                duration: "until_end_of_your_next_turn",
                variables: {afflicted_creature: "primary_target"},
                conditions: ["$includes(afflicted_creature, defender)"],
                status: {
                    type: "gain_damage_roll_bonus",
                    value: '$attr_mod(owner, "cha")',
                    consume_on_trigger: true,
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
            ],
            assertions: [
                {assert: "status_count", creature: "ally", rule_type: "gain_attack_bonus", count: 1},
                {assert: "status_count", creature: "ally", rule_type: "gain_damage_roll_bonus", count: 1},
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
            ],
            assertions: [
                {assert: "status_count", creature: "ally", rule_type: "gain_damage_roll_bonus", count: 0},
            ],
        },
    ],
}