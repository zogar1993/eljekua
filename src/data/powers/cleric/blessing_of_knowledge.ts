import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";

const CLERIC_POSITION = {x: 0, y: 1, footprint: 1} as const
const ENEMY_POSITION = {x: 1, y: 1, footprint: 1} as const
const ALLY_POSITION = {x: 2, y: 1, footprint: 1} as const

const THREE_CREATURE_SETUP = [
    {name: "cleric", role: "owner" as const, position: CLERIC_POSITION, team: 1},
    {name: "ally", position: ALLY_POSITION, team: 1},
    {name: "enemy", position: ENEMY_POSITION, team: 2},
] as const

const hit_enemy_setup = [
    {step: "start_battle" as const},
    {step: "set_turn" as const, creature: "cleric"},
    {step: "select_option" as const, creature: "cleric", option: "Blessing of Knowledge"},
    {step: "select_target" as const, creature: "cleric", target: "enemy"},
    {step: "select_hit" as const, creature: "cleric", target: "enemy", hit_status: HIT_STATUS.HIT},
]

export const power: PowerDefinition = {
    name: "Blessing of Knowledge",
    class: "Cleric",
    level: 1,
    description: "You lay into a foe, the attack revealing an opening that your ally can exploit.",
    keywords: ["Divine", "Weapon"],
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
    damage: {
        lvl_1: '$add({1W},$attr_mod(owner, "wis"))',
        lvl_21: '$add({2W},$attr_mod(owner, "wis"))',
    },
    roll: {
        attack: "wis",
        defense: "ac",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target",
            },
            {
                type: INSTRUCTION_TYPE.SELECT_TARGET,
                targeting_type: "ranged",
                target_type: "ally",
                amount: 1,
                distance: 5,
                target_label: "blessed_creature",
            },
            {
                type: INSTRUCTION_TYPE.APPLY_STATUS,
                target_label: "primary_target",
                duration: "until_end_of_your_next_turn",
                variables: {afflicted_creature: "blessed_creature"},
                conditions: ["$includes(afflicted_creature, attacker)"],
                status: {
                    type: "grant_combat_advantage",
                },
            },
        ],
    },
    tests: [
        {
            name: "grants combat advantage against the target to an ally",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [...hit_enemy_setup, {step: "select_option", creature: "cleric", option: "End turn"}],
            assertions: [
                {assert: "has_combat_advantage", attacker: "ally", defender: "enemy", value: true},
            ],
        },
        {
            name: "expires at the end of the power owner's next turn",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [
                ...hit_enemy_setup,
                {step: "select_option", creature: "cleric", option: "End turn"},
                {step: "set_turn", creature: "ally"},
                {step: "select_option", creature: "ally", option: "End turn"},
                {step: "set_turn", creature: "enemy"},
                {step: "select_option", creature: "enemy", option: "End turn"},
                {step: "set_turn", creature: "cleric"},
                {step: "select_option", creature: "cleric", option: "End turn"},
            ],
            assertions: [
                {assert: "status_count", creature: "enemy", rule_type: "grant_combat_advantage", count: 0},
            ],
        },
        {
            name: "does not grant combat advantage to allies other than the one selected",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "cleric", role: "owner" as const, position: CLERIC_POSITION, team: 1},
                {name: "ally", position: {x: 0, y: 2, footprint: 1}, team: 1},
                {name: "other_ally", position: ALLY_POSITION, team: 1},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
            ],
            steps: [
                ...hit_enemy_setup,
                {step: "select_target", creature: "cleric", target: "other_ally"},
                {step: "select_option", creature: "cleric", option: "End turn"},
            ],
            assertions: [
                {assert: "has_combat_advantage", attacker: "other_ally", defender: "enemy", value: true},
                {assert: "has_combat_advantage", attacker: "ally", defender: "enemy", value: false},
            ],
        },
        {
            name: "does not grant combat advantage against enemies other than the target",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "cleric", role: "owner" as const, position: CLERIC_POSITION, team: 1},
                {name: "ally", position: ALLY_POSITION, team: 1},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
                {name: "other_enemy", position: {x: 1, y: 3, footprint: 1}, team: 2},
            ],
            steps: [...hit_enemy_setup, {step: "select_option", creature: "cleric", option: "End turn"}],
            assertions: [
                {assert: "has_combat_advantage", attacker: "ally", defender: "enemy", value: true},
                {assert: "has_combat_advantage", attacker: "ally", defender: "other_enemy", value: false},
            ],
        },
    ],
}