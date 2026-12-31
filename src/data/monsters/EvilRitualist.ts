import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";
import type {Monster} from "data/monsters/Monster";

const RITUALIST_POSITION = {x: 0, y: 0, footprint: 1} as const
const NEAR_ALLY_POSITION = {x: 2, y: 0, footprint: 1} as const
const FAR_ALLY_POSITION = {x: 6, y: 0, footprint: 1} as const
const ENEMY_ADJACENT_TO_RITUALIST = {x: 1, y: 0, footprint: 1} as const
const ENEMY_ADJACENT_TO_ALLY = {x: 3, y: 0, footprint: 1} as const
const ENEMY_ADJACENT_TO_FAR_ALLY = {x: 7, y: 0, footprint: 1} as const

const ritualist_owner = {
    name: "ritualist",
    role: "owner" as const,
    position: RITUALIST_POSITION,
    team: 2,
} as const

const crit_with_melee_basic_attack = (
    attacker: string,
    target: string,
) => [
    {step: "select_option" as const, creature: attacker, option: "Melee Basic Attack"},
    {step: "select_target" as const, creature: attacker, target},
    {step: "select_hit" as const, creature: attacker, target, hit_status: HIT_STATUS.CRIT},
]

const sacrificial_dagger: PowerDefinition = {
    name: "Sacrificial Dagger",
    type: {
        action: "standard",
        cooldown: "at-will",
        attack: true,
        traits: ["melee_basic_attack"],
    },
    targeting: {
        targeting_type: "melee_weapon",
        target_type: "enemy",
        amount: 1
    },
    damage: "4",
    roll: {
        attack: "6",
        defense: "ac",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target"
            }
        ]
    },
}

const unholy_vigor: PowerDefinition = {
    name: "Unholy Vigor",
    type: {
        action: "free_attack",
        cooldown: "at-will",
        attack: true,
    },
    interception: {
        type: "reaction",
        intercepts: ["critical_hit"],
        conditions: [
            `$is_lower_or_equal($distance(trigger_activator,trigger_owner),5)`,
            `$or($is_ally(trigger_activator, trigger_owner),$equals(trigger_activator, trigger_owner))`,
        ],
    },
    effect: [
        {
            type: INSTRUCTION_TYPE.ADD_POWERS_AS_OPTIONS,
            creature: "owner",
            cost: "free_attack",
            filter: "melee_basic_attack"
        }
    ],
    tests: [
        {
            name: "triggers on self crit",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                ritualist_owner,
                {name: "enemy", position: ENEMY_ADJACENT_TO_RITUALIST, team: 1},
            ],
            steps: [
                {step: "start_battle"},
                {step: "set_turn", creature: "ritualist"},
                ...crit_with_melee_basic_attack("ritualist", "enemy"),
            ],
            assertions: [
                {assert: "can_select_option", option: "Unholy Vigor"},
            ],
        },
        {
            name: "triggers on ally crit",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                ritualist_owner,
                {name: "ally", position: NEAR_ALLY_POSITION, team: 2},
                {name: "enemy", position: ENEMY_ADJACENT_TO_ALLY, team: 1},
            ],
            steps: [
                {step: "start_battle"},
                {step: "set_turn", creature: "ally"},
                ...crit_with_melee_basic_attack("ally", "enemy"),
            ],
            assertions: [
                {assert: "can_select_option", option: "Unholy Vigor"},
            ],
        },
        {
            name: "does not trigger on far away ally crit",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                ritualist_owner,
                {name: "ally", position: FAR_ALLY_POSITION, team: 2},
                {name: "enemy", position: ENEMY_ADJACENT_TO_FAR_ALLY, team: 1},
            ],
            steps: [
                {step: "start_battle"},
                {step: "set_turn", creature: "ally"},
                ...crit_with_melee_basic_attack("ally", "enemy"),
                {step: "select_option", creature: "ally", option: "End turn"},
            ],
            assertions: [
                {assert: "options_exclude", options: ["Unholy Vigor"]},
            ],
        },
        {
            name: "the trigger can be ignored",
            attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS,
            creatures: [
                ritualist_owner,
                {name: "ally", position: NEAR_ALLY_POSITION, team: 2},
                {name: "enemy", position: ENEMY_ADJACENT_TO_ALLY, team: 1},
            ],
            steps: [
                {step: "start_battle"},
                {step: "set_turn", creature: "ally"},
                ...crit_with_melee_basic_attack("ally", "enemy"),
                {step: "select_option", creature: "ritualist", option: "Ignore"},
                {step: "select_option", creature: "ally", option: "End turn"},
            ],
            assertions: [
                {assert: "options_exclude", options: ["Unholy Vigor"]},
            ],
        },
    ],
}

const evil_ritualist: Monster = {
    template: "Evil Ritualist",
    size: "medium",
    race: "human",
    keywords: ["natural", "humanoid"],
    level: 1,
    xp: 25,
    archetypes: ["minion", "skirmisher"],
    initiative: 5,
    senses: {
        perception: 0
    },
    alignment: "unaligned",
    languages: [],
    hp: 1,
    defenses: {
        ac: 15,
        fortitude: 13,
        reflex: 14,
        will: 13
    },
    speed: 6,
    powers: [
        sacrificial_dagger,
        unholy_vigor
    ],
    attributes: {
        str: 10,
        con: 10,
        dex: 16,
        int: 10,
        wis: 10,
        cha: 10
    },
    constant_rules: []
}

export {evil_ritualist}