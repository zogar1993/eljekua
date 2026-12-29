import {INSTRUCTION_TYPE_DEFINITION, type PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

export const power: PowerDefinition = {
    name: "Bull Rush",
    type: {
        action: "standard",
        cooldown: "at-will",
        attack: true,
    },
    targeting: {
        targeting_type: "adjacent",
        target_type: "creature",
        amount: 1,
        conditions: [
            `$is_greater_or_equal($add($size(owner),1),$size(filter_creature))`,
        ],
    },
    roll: {
        attack: "str",
        defense: "fortitude",
        hit: [
            {
                type: INSTRUCTION_TYPE.SAVE_VARIABLE,
                value: "$position(primary_target)",
                label: "primary_target_original_position",
            },
            {
                type: "push",
                amount: 1,
                target_label: "primary_target",
            },
            {
                type: INSTRUCTION_TYPE_DEFINITION.CONDITION,
                condition: "$not_equals($position(primary_target),primary_target_original_position)",
                instructions_true: [
                    {
                        type: INSTRUCTION_TYPE.SHIFT,
                        target_label: "owner",
                        destination_label: "primary_target_original_position",
                    },
                ],
            },
        ],
    },
}