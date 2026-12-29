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

const sanction_enemy_setup = [
    {step: "start_battle" as const},
    {step: "set_turn" as const, creature: "cleric"},
    {step: "select_option" as const, creature: "cleric", option: "Blessing of Law"},
    {step: "select_target" as const, creature: "cleric", target: "enemy"},
    {step: "select_hit" as const, creature: "cleric", target: "enemy", hit_status: HIT_STATUS.MISS},
]

const enemy_attack_ally = [
    {step: "select_option" as const, creature: "enemy", option: "Melee Basic Attack"},
    {step: "select_target" as const, creature: "enemy", target: "ally"},
    {step: "select_hit" as const, creature: "enemy", target: "ally", hit_status: HIT_STATUS.HIT},
]

const CONSTITUTION_MODIFIER = 2

export const power: PowerDefinition = {
    name: "Blessing of Law",
    class: "Cleric",
    level: 1,
    description: "Your attack is a challenge to your foe and a divine sanction against battling anyone but yourself.",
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
        ],
    },
    effect: [
        {
            type: INSTRUCTION_TYPE.APPLY_STATUS,
            target_label: "primary_target",
            duration: "until_start_of_your_next_turn",
            conditions: [
                '$is_greater($count($filter_creatures(targets, $is_ally(filter_creature, status_author))), 0)',
            ],
            status: {
                type: "trigger_instructions",
                trigger: "on_attack",
                consume_on_trigger: true,
                instructions: [
                    {
                        type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                        value: '$attr_mod(status_author, "con")',
                        author_label: "status_author",
                        target_label: "attacker",
                    },
                ],
            },
        },
    ],
    tests: [
        {
            name: "deals constitution damage the first time the target attacks an ally",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [
                ...sanction_enemy_setup,
                {step: "select_option", creature: "cleric", option: "End turn"},
                {step: "set_turn", creature: "enemy"},
                ...enemy_attack_ally,
                {step: "select_option", creature: "enemy", option: "End turn"},
            ],
            assertions: [
                {assert: "hp", creature: "enemy", hp_current: 10 - CONSTITUTION_MODIFIER},
            ],
        },
        {
            name: "does not trigger when the target attacks the power owner",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [
                ...sanction_enemy_setup,
                {step: "select_option", creature: "cleric", option: "End turn"},
                {step: "set_turn", creature: "enemy"},
                {step: "select_option", creature: "enemy", option: "Melee Basic Attack"},
                {step: "select_target", creature: "enemy", target: "cleric"},
                {step: "select_hit", creature: "enemy", target: "cleric", hit_status: HIT_STATUS.HIT},
                {step: "select_option", creature: "enemy", option: "End turn"},
            ],
            assertions: [
                {assert: "hp", creature: "enemy", hp_current: 10},
            ],
        },
        {
            name: "triggers only once",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [
                ...sanction_enemy_setup,
                {step: "select_option", creature: "cleric", option: "End turn"},
                {step: "set_turn", creature: "enemy"},
                ...enemy_attack_ally,
                {step: "select_option", creature: "enemy", option: "End turn"},
                {step: "set_turn", creature: "enemy"},
                ...enemy_attack_ally,
                {step: "select_option", creature: "enemy", option: "End turn"},
            ],
            assertions: [
                {assert: "hp", creature: "enemy", hp_current: 10 - CONSTITUTION_MODIFIER},
            ],
        },
        {
            name: "applies the sanction on a miss",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [
                {step: "start_battle"},
                {step: "set_turn", creature: "cleric"},
                {step: "select_option", creature: "cleric", option: "Blessing of Law"},
                {step: "select_target", creature: "cleric", target: "enemy"},
                {step: "select_hit", creature: "cleric", target: "enemy", hit_status: HIT_STATUS.MISS},
                {step: "select_option", creature: "cleric", option: "End turn"},
                {step: "set_turn", creature: "enemy"},
                ...enemy_attack_ally,
                {step: "select_option", creature: "enemy", option: "End turn"},
            ],
            assertions: [
                {assert: "hp", creature: "enemy", hp_current: 10 - CONSTITUTION_MODIFIER},
            ],
        },
        {
            name: "expires at the start of the power owner's next turn",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [
                ...sanction_enemy_setup,
                {step: "select_option", creature: "cleric", option: "End turn"},
                {step: "set_turn", creature: "ally"},
                {step: "select_option", creature: "ally", option: "End turn"},
                {step: "set_turn", creature: "enemy"},
                {step: "select_option", creature: "enemy", option: "End turn"},
                {step: "set_turn", creature: "cleric"},
                {step: "select_option", creature: "cleric", option: "End turn"},
                {step: "set_turn", creature: "enemy"},
                ...enemy_attack_ally,
                {step: "select_option", creature: "enemy", option: "End turn"},
            ],
            assertions: [
                {assert: "hp", creature: "enemy", hp_current: 10},
            ],
        },
    ],
}