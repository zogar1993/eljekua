import type {IRPower} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

export const power: IRPower = {
    name: "Walk",
    type: {
        action: "movement",
        cooldown: "at-will",
        attack: false,
    },
    targeting: {
        targeting_type: "movement",
        distance: "$speed(owner)",
    },
    effect: [
        {
            type: INSTRUCTION_TYPE.WALK,
            target_label: "owner",
            destination_label: "primary_target"
        }
    ]
}