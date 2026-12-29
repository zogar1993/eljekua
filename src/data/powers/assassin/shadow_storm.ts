import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";

const ASSASSIN_POSITION = {x: 0, y: 1, footprint: 1} as const
const ENEMY_POSITION = {x: 1, y: 1, footprint: 1} as const
const ADJACENT_TO_ENEMY_POSITION = {x: 2, y: 1, footprint: 1} as const

const DEXTERITY_MODIFIER = 2
const ADJACENT_CREATURE_BONUS_DAMAGE_AT_LEVEL_1 = 1
const ADJACENT_CREATURE_BONUS_DAMAGE_AT_LEVEL_21 = 2
const WEAPON_DIE_STUB_VALUE = 20
const WEAPON_DAMAGE_DICE_AT_LEVEL_1 = 1
const WEAPON_DAMAGE_DICE_AT_LEVEL_21 = 2

const hit_enemy_setup = [
    {step: "start_battle" as const},
    {step: "set_turn" as const, creature: "assassin"},
    {step: "select_option" as const, creature: "assassin", option: "Shadow Storm"},
    {step: "select_target" as const, creature: "assassin", target: "enemy"},
    {step: "select_hit" as const, creature: "assassin", target: "enemy", hit_status: HIT_STATUS.HIT},
]

export const power: PowerDefinition = {
    name: "Shadow Storm",
    class: "Assassin",
    level: 1,
    description: "Your tie to the Shadowfell calls on the living shadows around your foe, causing them to claw at it as you make your attack.",
    keywords: ["Shadow", "Weapon"],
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
        lvl_1: '$add({1W},$attr_mod(owner, "dex"),$count($adjacent_creatures(primary_target)))',
        lvl_21: '$add({2W},$attr_mod(owner, "dex"),$multiply(2,$count($adjacent_creatures(primary_target))))',
    },
    roll: {
        attack: "dex",
        defense: "ac",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target",
            },
        ],
    },
    tests: [
        {
            name: "adds damage for creatures adjacent to the target",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "assassin", role: "owner", position: ASSASSIN_POSITION, team: 1},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
                {name: "bystander", position: ADJACENT_TO_ENEMY_POSITION, team: 2},
            ],
            steps: [...hit_enemy_setup, {step: "select_option" as const, creature: "assassin", option: "End turn"}],
            assertions: [
                {
                    assert: "hp",
                    creature: "enemy",
                    hp_current: 10 - WEAPON_DIE_STUB_VALUE * WEAPON_DAMAGE_DICE_AT_LEVEL_1 - DEXTERITY_MODIFIER - ADJACENT_CREATURE_BONUS_DAMAGE_AT_LEVEL_1 * 2,
                },
            ],
        },
        {
            name: "adds less damage when only the attacker is adjacent to the target",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "assassin", role: "owner", position: ASSASSIN_POSITION, team: 1},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
            ],
            steps: [...hit_enemy_setup, {step: "select_option" as const, creature: "assassin", option: "End turn"}],
            assertions: [
                {
                    assert: "hp",
                    creature: "enemy",
                    hp_current: 10 - WEAPON_DIE_STUB_VALUE * WEAPON_DAMAGE_DICE_AT_LEVEL_1 - DEXTERITY_MODIFIER - ADJACENT_CREATURE_BONUS_DAMAGE_AT_LEVEL_1,
                },
            ],
        },
        {
            name: "adds more adjacent damage at level 21",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "assassin", role: "owner", position: ASSASSIN_POSITION, team: 1, level: 21},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
                {name: "bystander", position: ADJACENT_TO_ENEMY_POSITION, team: 2},
            ],
            steps: [...hit_enemy_setup, {step: "select_option" as const, creature: "assassin", option: "End turn"}],
            assertions: [
                {
                    assert: "hp",
                    creature: "enemy",
                    hp_current: 10 - WEAPON_DIE_STUB_VALUE * WEAPON_DAMAGE_DICE_AT_LEVEL_21 - DEXTERITY_MODIFIER - ADJACENT_CREATURE_BONUS_DAMAGE_AT_LEVEL_21 * 2,
                },
            ],
        },
    ],
}