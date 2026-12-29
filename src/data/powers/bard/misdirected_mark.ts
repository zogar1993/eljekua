import {INSTRUCTION_TYPE_DEFINITION, type PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";

const BARD_POSITION = {x: 0, y: 1, footprint: 1} as const
const ALLY_POSITION = {x: 2, y: 1, footprint: 1} as const
const FAR_ALLY_POSITION = {x: 0, y: 7, footprint: 1} as const
const ENEMY_POSITION = {x: 5, y: 1, footprint: 1} as const

const mark_hit_setup = [
    {step: "start_battle" as const},
    {step: "set_turn" as const, creature: "bard"},
    {step: "select_option" as const, creature: "bard", option: "Misdirected Mark"},
    {step: "select_target" as const, creature: "bard", target: "enemy"},
    {step: "select_hit" as const, creature: "bard", target: "enemy", hit_status: HIT_STATUS.HIT},
]

const THREE_CREATURE_SETUP = [
    {name: "bard", role: "owner" as const, position: BARD_POSITION, team: 1},
    {name: "ally", position: ALLY_POSITION, team: 1},
    {name: "enemy", position: ENEMY_POSITION, team: 2},
] as const

export const power: PowerDefinition = {
    name: "Misdirected Mark",
    class: "Bard",
    level: 1,
    description: "You conceal your arcane attack, tricking your foe into thinking the attack came from one of your allies.",
    keywords: ["Arcane", "Implement"],
    type: {
        action: "standard",
        cooldown: "at-will",
        attack: true,
    },
    targeting: {
        targeting_type: "ranged",
        target_type: "creature",
        amount: 1,
        distance: "10",
    },
    damage: {
        lvl_1: '$add({1d8},$attr_mod(owner, "cha"))',
        lvl_21: '$add({2d8},$attr_mod(owner, "cha"))',
    },
    roll: {
        attack: "cha",
        defense: "reflex",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target",
            },
            {
                type: INSTRUCTION_TYPE_DEFINITION.CONDITION,
                condition: "$any($active_creatures(), $and($is_ally(owner, filter_creature), $is_lower_or_equal($distance(owner, filter_creature), 5)))",
                instructions_true: [
                    {
                        type: INSTRUCTION_TYPE.SELECT_TARGET,
                        targeting_type: "ranged",
                        target_type: "ally",
                        amount: 1,
                        distance: 5,
                        target_label: "marker_creature",
                    },
                    {
                        type: INSTRUCTION_TYPE.APPLY_STATUS,
                        target_label: "primary_target",
                        duration: "until_end_of_your_next_turn",
                        status: {type: "marked", marker_creature: "marker_creature"},
                    },
                ],
            },
        ],
    },
    tests: [
        {
            name: "resolves without marking when no ally is within 5 squares",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                {name: "bard", role: "owner", position: BARD_POSITION, team: 1},
                {name: "ally", position: FAR_ALLY_POSITION, team: 1},
                {name: "enemy", position: ENEMY_POSITION, team: 2},
            ],
            steps: [...mark_hit_setup],
            assertions: [
                {assert: "status_count", creature: "enemy", rule_type: "marked", count: 0},
            ],
        },
        {
            name: "marks the enemy with the chosen ally as the marking creature",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [...THREE_CREATURE_SETUP],
            steps: [...mark_hit_setup],
            assertions: [
                {assert: "status_count", creature: "enemy", rule_type: "marked", count: 1},
                {assert: "marked_by", creature: "enemy", marker_creature: "ally"},
            ],
        },
    ],
}