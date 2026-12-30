import {INSTRUCTION_TYPE_DEFINITION, type PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";

const FIGHTER_POSITION = {x: 1, y: 1, footprint: 1} as const
const PRIMARY_ENEMY_POSITION = {x: 2, y: 1, footprint: 1} as const
const ONLY_SECONDARY_ENEMY_POSITION = {x: 1, y: 2, footprint: 1} as const
const SECONDARY_ENEMY_A_POSITION = {x: 1, y: 0, footprint: 1} as const
const SECONDARY_ENEMY_B_POSITION = {x: 0, y: 1, footprint: 1} as const

const DEFAULT_HP = 10
const STRENGTH_MODIFIER_DAMAGE = 2
const WEAPON_DIE_STUB_VALUE = 20
const PRIMARY_HIT_DAMAGE = WEAPON_DIE_STUB_VALUE + STRENGTH_MODIFIER_DAMAGE

const cleave_hit_setup = [
    {step: "start_battle" as const},
    {step: "set_turn" as const, creature: "fighter"},
    {step: "select_option" as const, creature: "fighter", option: "Cleave"},
    {step: "select_target" as const, creature: "fighter", target: "primary_enemy"},
    {step: "select_hit" as const, creature: "fighter", target: "primary_enemy", hit_status: HIT_STATUS.HIT},
]

export const power: PowerDefinition = {
    name: "Cleave",
    description: "You hit one enemy, then cleave into another.",
    type: {
        action: "standard",
        cooldown: "at-will",
        attack: true,
    },
    targeting: {
        targeting_type: "melee_weapon",
        target_type: "enemy",
        amount: 1
    },
    damage: '$add({1W},$attr_mod(owner, "str"))',
    roll: {
        attack: "str",
        defense: "ac",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target"
            },
            //TODO automatically selecting when only one target is available should be an optional variable
            //TODO these instructions could be simplified to "attempt select target" or something that can be transformed at transform time
            {
                type: INSTRUCTION_TYPE_DEFINITION.CONDITION,
                condition: '$is_greater($count($filter_creatures($adjacent_creatures(owner), $and($are_enemies(owner, filter_creature), $not($equals(filter_creature, primary_target))))), 0)',
                instructions_true: [
                    {
                        type: INSTRUCTION_TYPE.SELECT_TARGET,
                        targeting_type: "adjacent",
                        target_type: "enemy",
                        amount: 1,
                        conditions: ["$not($equals(filter_creature, primary_target))"],
                        target_label: "secondary_target"
                    },
                    {
                        type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                        value: '$attr_mod(owner, "str")',
                        target_label: "secondary_target",
                    },
                ]
            }
        ]
    },
    tests: [
        {
            name: "concludes without a secondary target when no other adjacent enemy exists",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "fighter", role: "owner" as const, position: FIGHTER_POSITION, team: 1},
                {name: "primary_enemy", position: PRIMARY_ENEMY_POSITION, team: 2},
            ],
            steps: [
                ...cleave_hit_setup,
                {step: "select_option", creature: "fighter", option: "End turn"},
            ],
            assertions: [
                {assert: "hp", creature: "primary_enemy", hp_current: DEFAULT_HP - PRIMARY_HIT_DAMAGE},
            ],
        },
        {
            name: "automatically damages the only adjacent secondary enemy",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "fighter", role: "owner" as const, position: FIGHTER_POSITION, team: 1},
                {name: "primary_enemy", position: PRIMARY_ENEMY_POSITION, team: 2},
                {name: "secondary_enemy", position: ONLY_SECONDARY_ENEMY_POSITION, team: 2},
            ],
            steps: [
                ...cleave_hit_setup,
                {step: "select_option", creature: "fighter", option: "End turn"},
            ],
            assertions: [
                {assert: "hp", creature: "primary_enemy", hp_current: DEFAULT_HP - PRIMARY_HIT_DAMAGE},
                {assert: "hp", creature: "secondary_enemy", hp_current: DEFAULT_HP - STRENGTH_MODIFIER_DAMAGE},
            ],
        },
        {
            name: "damages a chosen secondary enemy when several are adjacent",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "fighter", role: "owner" as const, position: FIGHTER_POSITION, team: 1},
                {name: "primary_enemy", position: PRIMARY_ENEMY_POSITION, team: 2},
                {name: "secondary_enemy_a", position: SECONDARY_ENEMY_A_POSITION, team: 2},
                {name: "secondary_enemy_b", position: SECONDARY_ENEMY_B_POSITION, team: 2},
            ],
            steps: [
                ...cleave_hit_setup,
                {step: "select_target", creature: "fighter", target: "secondary_enemy_b"},
                {step: "select_option", creature: "fighter", option: "End turn"},
            ],
            assertions: [
                {assert: "hp", creature: "primary_enemy", hp_current: DEFAULT_HP - PRIMARY_HIT_DAMAGE},
                {assert: "hp", creature: "secondary_enemy_b", hp_current: DEFAULT_HP - STRENGTH_MODIFIER_DAMAGE},
                {assert: "hp", creature: "secondary_enemy_a", hp_current: DEFAULT_HP},
            ],
        },
        {
            name: "still damages a minion secondary target because cleave damage is not a damage roll",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "fighter", role: "owner" as const, position: FIGHTER_POSITION, team: 1},
                {name: "primary_enemy", position: PRIMARY_ENEMY_POSITION, team: 2},
                {name: "minion_secondary", position: ONLY_SECONDARY_ENEMY_POSITION, team: 2, archetypes: ["minion"]},
            ],
            steps: [
                ...cleave_hit_setup,
                {step: "select_option", creature: "fighter", option: "End turn"},
            ],
            assertions: [
                {assert: "hp", creature: "primary_enemy", hp_current: DEFAULT_HP - PRIMARY_HIT_DAMAGE},
                {assert: "hp", creature: "minion_secondary", hp_current: DEFAULT_HP - STRENGTH_MODIFIER_DAMAGE},
            ],
        },
    ],
}