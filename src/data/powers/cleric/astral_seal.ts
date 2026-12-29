import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";

const CLERIC_POSITION = {x: 0, y: 1, footprint: 1} as const
const ALLY_POSITION = {x: 2, y: 1, footprint: 1} as const
const ENEMY_POSITION = {x: 3, y: 1, footprint: 1} as const
const MELEE_CLERIC_POSITION = {x: 2, y: 1, footprint: 1} as const

const SEALED_DEFENSE_TOTAL = 10
const UNSSEALED_DEFENSE_TOTAL = 12

const seal_hit_setup = [
    {step: "start_battle" as const},
    {step: "set_turn" as const, creature: "cleric"},
    {step: "select_option" as const, creature: "cleric", option: "Astral Seal"},
    {step: "select_target" as const, creature: "cleric", target: "enemy"},
    {step: "select_hit" as const, creature: "cleric", target: "enemy", hit_status: HIT_STATUS.HIT},
]

const ally_attack_hit = [
    {step: "set_turn" as const, creature: "ally"},
    {step: "select_option" as const, creature: "ally", option: "Melee Basic Attack"},
    {step: "select_target" as const, creature: "ally", target: "enemy"},
    {step: "select_hit" as const, creature: "ally", target: "enemy", hit_status: HIT_STATUS.HIT},
]

const cleric_attack_hit = [
    {step: "select_option" as const, creature: "cleric", option: "Melee Basic Attack"},
    {step: "select_target" as const, creature: "cleric", target: "enemy"},
    {step: "select_hit" as const, creature: "cleric", target: "enemy", hit_status: HIT_STATUS.HIT},
]

const THREE_CREATURE_SETUP = [
    {name: "cleric", role: "owner" as const, position: CLERIC_POSITION, team: 1},
    {name: "ally", position: ALLY_POSITION, team: 1},
    {name: "enemy", position: ENEMY_POSITION, team: 2},
] as const

export const power: PowerDefinition = {
    name: "Astral Seal",
    class: "Cleric",
    level: 1,
    description: "You outline your enemy with the silver glow of the Astral Sea, and its healing light bathes your friend.",
    keywords: ["Divine", "Healing", "Implement"],
    type: {
        action: "standard",
        cooldown: "at-will",
        attack: true,
    },
    targeting: {
        targeting_type: "ranged",
        target_type: "creature",
        amount: 1,
        distance: "5",
    },
    roll: {
        attack: "wis",
        defense: "reflex",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_STATUS,
                target_label: "primary_target",
                duration: "until_end_of_your_next_turn",
                status: {
                    type: "apply_defense_modifier",
                    value: -2,
                    defenses: ["ac", "fortitude", "reflex", "will"],
                },
            },
            {
                type: INSTRUCTION_TYPE.APPLY_STATUS,
                target_label: "primary_target",
                duration: "until_end_of_your_next_turn",
                conditions: [
                    "$is_ally(attacker, status_author)",
                ],
                status: {
                    type: "trigger_instructions",
                    trigger: "on_being_hit",
                    consume_on_trigger: true,
                    instructions: [
                        {
                            type: INSTRUCTION_TYPE.RESTORE_HIT_POINTS,
                            value: '$add(2, $attr_mod(status_author, "cha"))',
                            target_label: "attacker",
                        },
                    ],
                },
            },
        ],
    },
    tests: [
        {
            name: "applies a penalty to all defenses",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [...seal_hit_setup, {step: "select_option", creature: "cleric", option: "End turn"}],
            assertions: [
                {assert: "status_count", creature: "enemy", rule_type: "trigger_instructions", trigger: "on_being_hit", count: 1},
                {assert: "defense_against", defender: "enemy", attacker: "cleric", defense: "ac", value: SEALED_DEFENSE_TOTAL},
                {assert: "defense_against", defender: "enemy", attacker: "cleric", defense: "fortitude", value: SEALED_DEFENSE_TOTAL},
                {assert: "defense_against", defender: "enemy", attacker: "cleric", defense: "reflex", value: SEALED_DEFENSE_TOTAL},
                {assert: "defense_against", defender: "enemy", attacker: "cleric", defense: "will", value: SEALED_DEFENSE_TOTAL},
            ],
        },
        {
            name: "keeps the defense penalty after the sealed enemy is hit",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [
                ...seal_hit_setup,
                ...ally_attack_hit,
                {step: "select_option", creature: "ally", option: "End turn"},
            ],
            assertions: [
                {assert: "defense_against", defender: "enemy", attacker: "cleric", defense: "reflex", value: SEALED_DEFENSE_TOTAL},
            ],
        },
        {
            name: "expires the defense penalty at the end of the power owner's next turn",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [
                ...seal_hit_setup,
                {step: "select_option", creature: "cleric", option: "End turn"},
                {step: "set_turn", creature: "ally"},
                {step: "select_option", creature: "ally", option: "End turn"},
                {step: "set_turn", creature: "enemy"},
                {step: "select_option", creature: "enemy", option: "End turn"},
                {step: "set_turn", creature: "cleric"},
                {step: "select_option", creature: "cleric", option: "End turn"},
            ],
            assertions: [
                {assert: "defense_against", defender: "enemy", attacker: "cleric", defense: "reflex", value: UNSSEALED_DEFENSE_TOTAL},
            ],
        },
        {
            name: "grants hit points to the first ally who hits the sealed enemy",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "cleric", role: "owner", position: CLERIC_POSITION, team: 1},
                {name: "ally", position: ALLY_POSITION, team: 1, hp_current: 6, hp_max: 20},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
            ],
            steps: [
                ...seal_hit_setup,
                ...ally_attack_hit,
                {step: "select_option", creature: "ally", option: "End turn"},
            ],
            assertions: [
                {assert: "hp_at_least", creature: "ally", hp_current: 7},
            ],
        },
        {
            name: "does not grant hit points on a second ally hit",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "cleric", role: "owner", position: CLERIC_POSITION, team: 1},
                {name: "ally", position: ALLY_POSITION, team: 1, hp_current: 6, hp_max: 20},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
            ],
            steps: [
                ...seal_hit_setup,
                ...ally_attack_hit,
                {step: "select_option", creature: "ally", option: "End turn"},
                {step: "set_turn", creature: "ally"},
                {step: "select_option", creature: "ally", option: "Melee Basic Attack"},
                {step: "select_target", creature: "ally", target: "enemy"},
                {step: "select_hit", creature: "ally", target: "enemy", hit_status: HIT_STATUS.HIT},
                {step: "select_option", creature: "ally", option: "End turn"},
            ],
            assertions: [
                {assert: "status_count", creature: "enemy", rule_type: "trigger_instructions", trigger: "on_being_hit", count: 0},
            ],
        },
        {
            name: "does not grant hit points when the power owner hits the sealed enemy",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "cleric", role: "owner", position: MELEE_CLERIC_POSITION, team: 1},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
            ],
            steps: [
                {step: "start_battle"},
                {step: "set_turn", creature: "cleric"},
                {step: "select_option", creature: "cleric", option: "Astral Seal"},
                {step: "select_target", creature: "cleric", target: "enemy"},
                {step: "select_hit", creature: "cleric", target: "enemy", hit_status: HIT_STATUS.HIT},
                {step: "select_option", creature: "cleric", option: "End turn"},
                {step: "set_turn", creature: "cleric"},
                ...cleric_attack_hit,
            ],
            assertions: [
                {assert: "hp", creature: "cleric", hp_current: 10},
                {assert: "status_count", creature: "enemy", rule_type: "trigger_instructions", trigger: "on_being_hit", count: 1},
                {assert: "can_select_option", option: "End turn"},
            ],
        },
    ],
}