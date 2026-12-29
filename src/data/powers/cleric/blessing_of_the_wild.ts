import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";

const CLERIC_POSITION = {x: 0, y: 1, footprint: 1} as const
const ENEMY_POSITION = {x: 1, y: 1, footprint: 1} as const
const ALLY_POSITION = {x: 2, y: 1, footprint: 1} as const
const ALLY_SHIFTED_POSITION = {x: 3, y: 1, footprint: 1} as const
const CLERIC_SHIFTED_POSITION = {x: 0, y: 0, footprint: 1} as const

const THREE_CREATURE_SETUP = [
    {name: "cleric", role: "owner" as const, position: CLERIC_POSITION, team: 1},
    {name: "ally", position: ALLY_POSITION, team: 1},
    {name: "enemy", position: ENEMY_POSITION, team: 2},
] as const

const attack_enemy_setup = [
    {step: "start_battle" as const},
    {step: "set_turn" as const, creature: "cleric"},
    {step: "select_option" as const, creature: "cleric", option: "Blessing of the Wild"},
    {step: "select_target" as const, creature: "cleric", target: "enemy"},
    {step: "select_hit" as const, creature: "cleric", target: "enemy", hit_status: HIT_STATUS.MISS},
]

export const power: PowerDefinition = {
    name: "Blessing of the Wild",
    class: "Cleric",
    level: 1,
    description: "Your attack calls on your god to grant the fleetness of a wild beast.",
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
            type: INSTRUCTION_TYPE.SELECT_TARGET,
            targeting_type: "ranged",
            target_type: ["ally", "self"],
            amount: 1,
            distance: 5,
            target_label: "shifting_creature",
        },
        {
            type: INSTRUCTION_TYPE.SAVE_VARIABLE,
            label: "blessing_of_the_wild__shift",
            power: {
                name: "Blessing of the Wild Shift",
                type: {
                    action: "free",
                },
                targeting: {
                    targeting_type: "movement",
                    distance: 1,
                },
                effect: [
                    {
                        type: INSTRUCTION_TYPE.SHIFT,
                        target_label: "owner",
                        destination_label: "primary_target",
                    },
                ],
            },
        },
        {
            type: INSTRUCTION_TYPE.EXECUTE_POWER,
            power_label: "blessing_of_the_wild__shift",
            initialization: [
                {from_label: "shifting_creature", to_label: "owner"},
            ],
        },
    ],
    tests: [
        {
            name: "grants a shift even on a miss",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [
                ...attack_enemy_setup,
                {step: "select_target", creature: "cleric", target: "cleric"},
                {step: "select_path", creature: "cleric", path: [CLERIC_POSITION, CLERIC_SHIFTED_POSITION]},
                {step: "select_option", creature: "cleric", option: "End turn"},
            ],
            assertions: [
                {assert: "position", creature: "cleric", at: CLERIC_SHIFTED_POSITION},
            ],
        },
        {
            name: "can shift an ally within 5 squares",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [
                ...attack_enemy_setup,
                {step: "select_target", creature: "cleric", target: "ally"},
                {step: "select_path", creature: "ally", path: [ALLY_POSITION, ALLY_SHIFTED_POSITION]},
                {step: "select_option", creature: "cleric", option: "End turn"},
            ],
            assertions: [
                {assert: "position", creature: "ally", at: ALLY_SHIFTED_POSITION},
                {assert: "position", creature: "cleric", at: CLERIC_POSITION},
            ],
        },
        {
            name: "can shift self",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [
                ...attack_enemy_setup,
                {step: "select_target", creature: "cleric", target: "cleric"},
                {step: "select_path", creature: "cleric", path: [CLERIC_POSITION, CLERIC_SHIFTED_POSITION]},
                {step: "select_option", creature: "cleric", option: "End turn"},
            ],
            assertions: [
                {assert: "position", creature: "cleric", at: CLERIC_SHIFTED_POSITION},
                {assert: "position", creature: "ally", at: ALLY_POSITION},
            ],
        },
    ],
}