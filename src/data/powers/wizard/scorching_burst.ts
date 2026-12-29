import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

export const power: PowerDefinition = {
    name: "Scorching Burst",
    description: "You create a vertical column of golden flames that burns all within.",
    type: {
        action: "standard",
        cooldown: "at-will",
        attack: true,
    },
    targeting: {
        targeting_type: "area_burst",
        target_type: "creature",
        amount: "all",
        distance: 10,
        radius: 1
    },
    damage: '$add({1d6},$attr_mod(owner, "int"))',
    roll: {
        attack: "int",
        defense: "reflex",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target",
                damage_types: ["fire"]
            },
        ]
    },
}