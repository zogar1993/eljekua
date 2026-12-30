import {INSTRUCTION_TYPE_DEFINITION, type PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";

const FIGHTER_POSITION = {x: 2, y: 2, footprint: 1} as const
const TARGET_POSITION = {x: 3, y: 2, footprint: 1} as const
const PUSHED_POSITION = {x: 4, y: 2, footprint: 1} as const

const hit_setup = [
    {step: "start_battle" as const},
    {step: "set_turn" as const, creature: "fighter"},
    {step: "select_option" as const, creature: "fighter", option: "Tide of Iron"},
    {step: "select_target" as const, creature: "fighter", target: "target"},
    {step: "select_hit" as const, creature: "fighter", target: "target", hit_status: HIT_STATUS.HIT},
]

export const power: PowerDefinition = {
    name: "Tide of Iron",
    class: "Fighter",
    level: 1,
    description: "After each swing, you use your shield to shove your foe backward, then you surge ahead.",
    keywords: ["Martial", "Weapon"],
    type: {
        action: "standard",
        cooldown: "at-will",
        attack: true,
    },
    prerequisites: [
        `$equipped(owner,"shield")`
    ],
    targeting: {
        targeting_type: "melee_weapon",
        target_type: "creature",
        amount: 1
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
                target_label: "primary_target"
            },
            {
                type: INSTRUCTION_TYPE_DEFINITION.CONDITION,
                condition: `$is_greater_or_equal($add($size(owner),1),$size(primary_target))`,
                instructions_true: [
                    {
                        type: INSTRUCTION_TYPE.OPTIONS,
                        options: [
                            {
                                text: "Push",
                                instructions: [
                                    {
                                        type: INSTRUCTION_TYPE.SAVE_VARIABLE,
                                        value: "$position(primary_target)",
                                        label: "primary_target_original_position"
                                    },
                                    {
                                        type: "push",
                                        amount: 1,
                                        target_label: "primary_target"
                                    },
                                    {
                                        type: INSTRUCTION_TYPE_DEFINITION.CONDITION,
                                        condition: "$not_equals($position(primary_target),primary_target_original_position)",
                                        instructions_true: [
                                            {
                                                type: INSTRUCTION_TYPE.OPTIONS,
                                                options: [
                                                    {
                                                        text: "Follow",
                                                        instructions: [
                                                            {
                                                                type: INSTRUCTION_TYPE.SELECT_TARGET,
                                                                targeting_type: "movement",
                                                                distance: 1,
                                                                destination_requirement: "$filter(targets, target, $share_surface(target, primary_target_original_position))",
                                                                target_label: "path_to_follow"
                                                            },
                                                            {
                                                                type: INSTRUCTION_TYPE.SHIFT,
                                                                target_label: "owner",
                                                                destination_label: "path_to_follow"
                                                            }
                                                        ]
                                                    },
                                                    {
                                                        text: "Don't Follow",
                                                        instructions: []
                                                    }
                                                ]
                                            },
                                        ]
                                    },
                                ]
                            },
                            {
                                text: "Don't Push",
                                instructions: []
                            }
                        ],
                    }
                ],
            }
        ]
    },
    tests: [
        {
            name: "cannot push a creature two sizes larger",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "fighter", role: "owner", position: FIGHTER_POSITION, team: 1},
                {name: "target", position: TARGET_POSITION, team: 2, size: "huge"},
            ],
            steps: hit_setup,
            assertions: [
                {assert: "options_exclude", options: ["Push"]},
                {assert: "can_select_option", option: "End turn"},
            ],
        },
        {
            name: "can choose not to push",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "fighter", role: "owner", position: FIGHTER_POSITION, team: 1},
                {name: "target", position: TARGET_POSITION, team: 2},
            ],
            steps: [
                ...hit_setup,
                {step: "select_option", creature: "fighter", option: "Don't Push"},
                {step: "select_option", creature: "fighter", option: "End turn"},
            ],
            assertions: [
                {assert: "position", creature: "fighter", at: FIGHTER_POSITION},
                {assert: "position", creature: "target", at: TARGET_POSITION},
            ],
        },
        {
            name: "can push without following",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "fighter", role: "owner", position: FIGHTER_POSITION, team: 1},
                {name: "target", position: TARGET_POSITION, team: 2},
            ],
            steps: [
                ...hit_setup,
                {step: "select_option", creature: "fighter", option: "Push"},
                {step: "select_path", creature: "fighter", path: [TARGET_POSITION, PUSHED_POSITION]},
                {step: "select_option", creature: "fighter", option: "Don't Follow"},
                {step: "select_option", creature: "fighter", option: "End turn"},
            ],
            assertions: [
                {assert: "position", creature: "fighter", at: FIGHTER_POSITION},
                {assert: "position", creature: "target", at: PUSHED_POSITION},
            ],
        },
        {
            name: "can push and follow",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "fighter", role: "owner", position: FIGHTER_POSITION, team: 1},
                {name: "target", position: TARGET_POSITION, team: 2},
            ],
            steps: [
                ...hit_setup,
                {step: "select_option", creature: "fighter", option: "Push"},
                {step: "select_path", creature: "fighter", path: [TARGET_POSITION, PUSHED_POSITION]},
                {step: "select_option", creature: "fighter", option: "Follow"},
                {step: "select_option", creature: "fighter", option: "End turn"},
            ],
            assertions: [
                {assert: "position", creature: "fighter", at: TARGET_POSITION},
                {assert: "position", creature: "target", at: PUSHED_POSITION},
            ],
        },
    ],
}