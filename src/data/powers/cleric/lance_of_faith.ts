import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

export const power: PowerDefinition = {
    name: "Lance of Faith",
    class: "Cleric",
    level: 1,
    description: "A brilliant ray of light sears your foe with golden radiance. Sparkles of light linger around the target, guiding your ally's attack.",
    keywords: ["Divine", "Implement", "Radiant"],
    type: {
        action: "standard",
        cooldown: "at-will",
        attack: true,
    },
    targeting: {
        targeting_type: "ranged",
        target_type: "creature",
        amount: 1,
        distance: "5",
    },
    damage: {
        lvl_1: '$add({1d8},$attr_mod(owner, "wis"))',
        lvl_21: '$add({2d8},$attr_mod(owner, "wis"))',
    },
    roll: {
        attack: "wis",
        defense: "reflex",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target",
                damage_types: ["radiant"],
            },
            {
                type: INSTRUCTION_TYPE.SELECT_TARGET,
                targeting_type: "line_of_sight",
                target_type: "ally",
                amount: 1,
                target_label: "buffed_ally",
            },
            {
                type: INSTRUCTION_TYPE.APPLY_STATUS,
                target_label: "buffed_ally",
                duration: "until_your_next_attack_roll_against_target",
                variables: {afflicted_creature: "primary_target"},
                conditions: ["$includes(afflicted_creature, defender)"],
                status: {
                    type: "gain_attack_bonus",
                    value: 2,
                },
            },
        ],
    },
}