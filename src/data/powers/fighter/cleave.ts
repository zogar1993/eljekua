import {IR_INSTRUCTION_TYPE, type IRPower} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

export const power: IRPower = {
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
                //TODO move exclude to conditions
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