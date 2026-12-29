import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

const ARDENT_POSITION = {x: 0, y: 1, footprint: 1} as const
const BLOODIED_ALLY_POSITION = {x: 2, y: 1, footprint: 1} as const
const HEALTHY_ALLY_POSITION = {x: 1, y: 1, footprint: 1} as const

const CHARISMA_MODIFIER = 2

const close_wounds_setup = [
    {step: "start_battle" as const},
    {step: "set_turn" as const, creature: "ardent"},
    {step: "select_option" as const, creature: "ardent", option: "Close Wounds"},
]

export const power: PowerDefinition = {
    name: "Close Wounds",
    class: "Ardent",
    level: 2,
    description: "Flesh knits, wounds stanch, and strength returns for a time.",
    keywords: ["Healing"],
    type: {
        action: "minor",
        cooldown: "encounter",
        attack: false,
    },
    targeting: {
        targeting_type: "ranged",
        target_type: "ally",
        amount: 1,
        distance: 5,
        conditions: ["$is_bloodied(filter_creature)"],
    },
    effect: [
        {
            type: INSTRUCTION_TYPE.ADD_TEMPORARY_HIT_POINTS,
            value: '$attr_mod(owner, "cha")',
            target_label: "primary_target",
        },
    ],
    tests: [
        {
            name: "does not allow targeting a non-bloodied ally",
            creatures: [
                {name: "ardent", role: "owner", position: ARDENT_POSITION, team: 1},
                {name: "healthy_ally", position: HEALTHY_ALLY_POSITION, team: 1, hp_current: 10, hp_max: 10},
                {name: "bloodied_ally", position: BLOODIED_ALLY_POSITION, team: 1, hp_current: 5, hp_max: 10},
            ],
            steps: [...close_wounds_setup],
            assertions: [
                {assert: "creature_can_be_targeted", creature: "healthy_ally", value: false},
                {assert: "creature_can_be_targeted", creature: "bloodied_ally", value: true},
            ],
        },
        {
            name: "grants temporary hit points to a bloodied ally",
            creatures: [
                {name: "ardent", role: "owner", position: ARDENT_POSITION, team: 1},
                {name: "bloodied_ally", position: BLOODIED_ALLY_POSITION, team: 1, hp_current: 5, hp_max: 10},
            ],
            steps: [
                ...close_wounds_setup,
                {step: "select_target", creature: "ardent", target: "bloodied_ally"},
            ],
            assertions: [
                {assert: "temporary_hit_points", creature: "bloodied_ally", value: CHARISMA_MODIFIER},
                {assert: "hp", creature: "bloodied_ally", hp_current: 5},
            ],
        },
    ],
}