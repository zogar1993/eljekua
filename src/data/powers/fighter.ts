import {IR_INSTRUCTION_TYPE, type IRPower} from "core/types";
import {
    transform_power_ir_into_vm_representation
} from "core/expressions/parser/transform_power_ir_into_vm_representation";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";
import {power_resolute_shield} from "data/powers/fighter/resolute_shield";
import {power_shield_faint} from "data/powers/fighter/shield_faint";

const sure_strike: IRPower = {
    name: "Sure Strike",
    description: "You trade power for precision.",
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
    damage: "{1W}",
    roll: {
        attack: "$add(str,2)",
        defense: "ac",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target"
            },
        ]
    },
}

const cleave: IRPower = {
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
                type: INSTRUCTION_TYPE.SELECT_TARGET,
                targeting_type: "adjacent",
                target_type: "enemy",
                amount: 1,
                exclude: ["primary_target"],
                target_label: "secondary_target"
            },
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target"
            },
            {
                type: IR_INSTRUCTION_TYPE.CONDITION,
                condition: "$exists(secondary_target)",
                instructions_true: [
                    {
                        type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                        value: '$attr_mod(owner, "str")',
                        target_label: "secondary_target",
                    },
                ]
            }
        ]
    },
}

const reaping_strike: IRPower = {
    name: "Reaping Strike",
    description: "You punctuate your scything attacks with wicked jabs and small cutting blows that slip through your enemy's defenses.",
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
        ],
        miss: [
            {
                type: IR_INSTRUCTION_TYPE.CONDITION,
                condition: `$equipped(owner,"two-handed")`,
                instructions_true: [
                    {
                        type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                        value: `$attr_mod(owner, "str")`,
                        target_label: "primary_target"
                    },
                ],
                instructions_false: [
                    {
                        type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                        value: `$attr_mod(owner, "str")`,
                        target_label: "primary_target",
                        half_damage: true
                    },
                ]
            },
        ]
    },
}

const TIDE_OF_IRON_FIGHTER_POSITION = {x: 2, y: 2, footprint: 1} as const
const TIDE_OF_IRON_TARGET_POSITION = {x: 3, y: 2, footprint: 1} as const
const TIDE_OF_IRON_PUSHED_POSITION = {x: 4, y: 2, footprint: 1} as const

const tide_of_iron_hit_setup = [
    {step: "start_battle" as const},
    {step: "turn" as const, creature: "fighter"},
    {step: "select_option" as const, creature: "fighter", option: "Tide of Iron"},
    {step: "select_target" as const, creature: "fighter", target: "target"},
    {step: "select_hit" as const, creature: "fighter", target: "target", hit_status: HIT_STATUS.HIT},
]

const tide_of_iron: IRPower = {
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
                type: IR_INSTRUCTION_TYPE.CONDITION,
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
                                        type: IR_INSTRUCTION_TYPE.CONDITION,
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
                                                                destination_requirement: "primary_target_original_position",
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
                {name: "fighter", role: "owner", position: TIDE_OF_IRON_FIGHTER_POSITION, team: 1},
                {name: "target", position: TIDE_OF_IRON_TARGET_POSITION, team: 2, size: "huge"},
            ],
            steps: tide_of_iron_hit_setup,
            assertions: [{assert: "options_exclude", options: ["Push"]}],
        },
        {
            name: "can choose not to push",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "fighter", role: "owner", position: TIDE_OF_IRON_FIGHTER_POSITION, team: 1},
                {name: "target", position: TIDE_OF_IRON_TARGET_POSITION, team: 2},
            ],
            steps: [
                ...tide_of_iron_hit_setup,
                {step: "select_option", creature: "fighter", option: "Don't Push"},
            ],
            assertions: [
                {assert: "position", creature: "fighter", at: TIDE_OF_IRON_FIGHTER_POSITION},
                {assert: "position", creature: "target", at: TIDE_OF_IRON_TARGET_POSITION},
            ],
        },
        {
            name: "can push without following",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "fighter", role: "owner", position: TIDE_OF_IRON_FIGHTER_POSITION, team: 1},
                {name: "target", position: TIDE_OF_IRON_TARGET_POSITION, team: 2},
            ],
            steps: [
                ...tide_of_iron_hit_setup,
                {step: "select_option", creature: "fighter", option: "Push"},
                {step: "select_option", creature: "fighter", option: "Don't Follow"},
            ],
            assertions: [
                {assert: "position", creature: "fighter", at: TIDE_OF_IRON_FIGHTER_POSITION},
                {assert: "position", creature: "target", at: TIDE_OF_IRON_PUSHED_POSITION},
            ],
        },
        {
            name: "can push and follow",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "fighter", role: "owner", position: TIDE_OF_IRON_FIGHTER_POSITION, team: 1},
                {name: "target", position: TIDE_OF_IRON_TARGET_POSITION, team: 2},
            ],
            steps: [
                ...tide_of_iron_hit_setup,
                {step: "select_option", creature: "fighter", option: "Push"},
                {step: "select_option", creature: "fighter", option: "Follow"},
            ],
            assertions: [
                {assert: "position", creature: "fighter", at: TIDE_OF_IRON_TARGET_POSITION},
                {assert: "position", creature: "target", at: TIDE_OF_IRON_PUSHED_POSITION},
            ],
        },
    ],
}

const brash_strike: IRPower = {
    name: "Brash Strike",
    description: "With a battle cry, you throw your whole body behind your attack.",
    type: {
        action: "standard",
        cooldown: "at-will",
        attack: true,
    },
    targeting: {
        targeting_type: "melee_weapon",
        target_type: "creature",
        amount: 1
    },
    damage: '$add({1W},$attr_mod(owner, "str"))',
    roll: {
        attack: "$add(str,2)",
        defense: "ac",
        hit: [
            {
                type: IR_INSTRUCTION_TYPE.CONDITION,
                condition: `$or($equipped(owner, "hammer"), $equipped(owner, "axe"), $equipped(owner, "mace"))`,
                instructions_true: [
                    {
                        type: INSTRUCTION_TYPE.SAVE_VARIABLE,
                        value: '$add($attr_mod(owner, "con"), primary_target)',
                        label: "primary_target"
                    },
                ]
            },
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target"
            }
        ],
    },
    effect: [
        {
            type: INSTRUCTION_TYPE.APPLY_STATUS,
            target_label: "owner",
            duration: "until_start_of_your_next_turn",
            variables: {afflicted_creature: "primary_target"},
            conditions: ["$includes(afflicted_creature, attacker)"],
            status: {
                type: "grant_combat_advantage",
            }
        }
    ]
}

const crushing_surge: IRPower = {
    name: "Crushing Surge",
    description: "The feel of your weapon crunching against the enemy puts your heart back in the fight.",
    keywords: ["Invigorating", "Martial", "Weapon"],
    type: {
        action: "standard",
        cooldown: "at-will",
        attack: true,
    },
    targeting: {
        targeting_type: "melee_weapon",
        target_type: "creature",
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
        ],
    },
}


export const FIGHTER_POWERS = [
    sure_strike,
    cleave,
    reaping_strike,
    tide_of_iron,
    brash_strike,
    crushing_surge,
    power_resolute_shield,
    power_shield_faint
].map(transform_power_ir_into_vm_representation)