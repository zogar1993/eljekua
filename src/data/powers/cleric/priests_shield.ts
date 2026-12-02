import {IR_INSTRUCTION_TYPE, type IRPower} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

export const power: IRPower = {
    name: "Priest's Shield",
    class: "Cleric",
    level: 1,
    description: "You utter a minor defensive prayer to protect a comrade as you attack with your weapon.",
    keywords: ["Divine", "Weapon"],
    type: {
        action: "standard",
        cooldown: "at-will",
        attack: true,
    },
    targeting: {
        targeting_type: "melee_weapon",
        target_type: "creature",
        amount: 1,
    },
    damage: {
        lvl_1: '$add({1W},$attr_mod(owner, "str"))',
        lvl_21: '$add({2W},$attr_mod(owner, "str"))',
    },
    roll: {
        attack: "str",
        defense: "ac",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target",
            },
            {
                type: INSTRUCTION_TYPE.SELECT_TARGET,
                targeting_type: "adjacent",
                target_type: "ally",
                amount: 1,
                target_label: "shielded_ally",
            },
            {
                type: IR_INSTRUCTION_TYPE.CONDITION,
                condition: "$exists(shielded_ally)",
                instructions_true: [
                    {
                        type: INSTRUCTION_TYPE.APPLY_STATUS,
                        target_label: "shielded_ally",
                        duration: "until_end_of_your_next_turn",
                        status: {
                            type: "apply_defense_modifier",
                            value: 1,
                            defenses: ["ac"],
                        },
                    },
                ]
            },
            {
                type: INSTRUCTION_TYPE.APPLY_STATUS,
                target_label: "owner",
                duration: "until_end_of_your_next_turn",
                status: {
                    type: "apply_defense_modifier",
                    value: 1,
                    defenses: ["ac"],
                },
            },
        ],
    },
}