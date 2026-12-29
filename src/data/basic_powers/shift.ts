import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

export const power: PowerDefinition = {
    name: "Shift",
    type: {
        action: "movement",
        cooldown: "at-will",
        attack: false,
    },
    targeting: {
        targeting_type: "movement",
        distance: 1
    },
    effect: [
        {
            type: INSTRUCTION_TYPE.SHIFT,
            target_label: "owner",
            destination_label: "primary_target"
        }
    ]
}