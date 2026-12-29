import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

export const power: PowerDefinition = {
    name: "Ray of Frost",
    class: "Wizard",
    level: 1,
    description: "You fire a blisteringly cold ray of white frost at your foe, slowing its movement.",
    keywords: ["Arcane", "Cold", "Evocation", "Implement"],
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
        lvl_1: '$add({1d6},$attr_mod(owner, "int"))',
        lvl_21: '$add({2d6},$attr_mod(owner, "int"))',
    },
    roll: {
        attack: "int",
        defense: "fortitude",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target",
                damage_types: ["cold"],
            },
            {
                type: INSTRUCTION_TYPE.APPLY_STATUS,
                target_label: "primary_target",
                duration: "until_end_of_your_next_turn",
                status: {type: "slowed"},
            },
        ],
    },
}