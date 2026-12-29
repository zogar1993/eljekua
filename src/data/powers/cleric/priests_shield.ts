import {INSTRUCTION_TYPE_DEFINITION, type PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";

const CLERIC_POSITION = {x: 2, y: 1, footprint: 1} as const
const ENEMY_POSITION = {x: 3, y: 1, footprint: 1} as const
const ALLY_POSITION = {x: 2, y: 2, footprint: 1} as const
const FAR_ALLY_POSITION = {x: 0, y: 0, footprint: 1} as const

const THREE_CREATURE_SETUP = [
    {name: "cleric", role: "owner" as const, position: CLERIC_POSITION, team: 1},
    {name: "ally", position: ALLY_POSITION, team: 1},
    {name: "enemy", position: ENEMY_POSITION, team: 2},
] as const

const BASE_AC = 12
const SHIELDED_AC = 13

const shield_hit_setup = [
    {step: "start_battle" as const},
    {step: "set_turn" as const, creature: "cleric"},
    {step: "select_option" as const, creature: "cleric", option: "Priest's Shield"},
    {step: "select_target" as const, creature: "cleric", target: "enemy"},
    {step: "select_hit" as const, creature: "cleric", target: "enemy", hit_status: HIT_STATUS.HIT},
]

export const power: PowerDefinition = {
    name: "Priest's Shield",
    class: "Cleric",
    level: 1,
    description: "You utter a minor defensive prayer to protect a comrade as you attack with your weapon.",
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
        lvl_1: '$add({1W},$attr_mod(owner, "str"))',
        lvl_21: '$add({2W},$attr_mod(owner, "str"))',
    },
    roll: {
        attack: "str",
        defense: "ac",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target",
            },
            {
                type: INSTRUCTION_TYPE_DEFINITION.CONDITION,
                condition: '$is_greater($count($filter_creatures($adjacent_creatures(owner), $is_ally(owner, filter_creature))), 0)',
                instructions_true: [
                    {
                        type: INSTRUCTION_TYPE.SELECT_TARGET,
                        targeting_type: "adjacent",
                        target_type: "ally",
                        amount: 1,
                        target_label: "shielded_ally",
                    },
                    {
                        type: INSTRUCTION_TYPE.APPLY_STATUS,
                        target_label: "shielded_ally",
                        duration: "until_end_of_your_next_turn",
                        status: {
                            type: "apply_defense_modifier",
                            value: 1,
                            defenses: ["ac"],
                        },
                    },
                ],
            },
            {
                type: INSTRUCTION_TYPE.APPLY_STATUS,
                target_label: "owner",
                duration: "until_end_of_your_next_turn",
                status: {
                    type: "apply_defense_modifier",
                    value: 1,
                    defenses: ["ac"],
                },
            },
        ],
    },
    tests: [
        {
            name: "grants +1 AC to the owner and a selected adjacent ally",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [...shield_hit_setup, {step: "select_option", creature: "cleric", option: "End turn"}],
            assertions: [
                {assert: "defense_against", defender: "cleric", attacker: "enemy", defense: "ac", value: SHIELDED_AC},
                {assert: "defense_against", defender: "ally", attacker: "enemy", defense: "ac", value: SHIELDED_AC},
            ],
        },
        {
            name: "grants +1 AC to the owner when no ally is adjacent",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "cleric", role: "owner", position: CLERIC_POSITION, team: 1},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
            ],
            steps: [...shield_hit_setup, {step: "select_option", creature: "cleric", option: "End turn"}],
            assertions: [
                {assert: "defense_against", defender: "cleric", attacker: "enemy", defense: "ac", value: SHIELDED_AC},
            ],
        },
        {
            name: "does not grant AC bonus to a non-adjacent ally",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "cleric", role: "owner", position: CLERIC_POSITION, team: 1},
                {name: "ally", position: FAR_ALLY_POSITION, team: 1},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
            ],
            steps: [...shield_hit_setup, {step: "select_option", creature: "cleric", option: "End turn"}],
            assertions: [
                {assert: "defense_against", defender: "cleric", attacker: "enemy", defense: "ac", value: SHIELDED_AC},
                {assert: "defense_against", defender: "ally", attacker: "enemy", defense: "ac", value: BASE_AC},
            ],
        },
        {
            name: "expires the AC bonus at the end of the power owner's next turn",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [
                ...shield_hit_setup,
                {step: "select_option", creature: "cleric", option: "End turn"},
                {step: "set_turn", creature: "ally"},
                {step: "select_option", creature: "ally", option: "End turn"},
                {step: "set_turn", creature: "enemy"},
                {step: "select_option", creature: "enemy", option: "End turn"},
                {step: "set_turn", creature: "cleric"},
                {step: "select_option", creature: "cleric", option: "End turn"},
            ],
            assertions: [
                {assert: "defense_against", defender: "cleric", attacker: "enemy", defense: "ac", value: BASE_AC},
                {assert: "defense_against", defender: "ally", attacker: "enemy", defense: "ac", value: BASE_AC},
            ],
        },
    ],
}