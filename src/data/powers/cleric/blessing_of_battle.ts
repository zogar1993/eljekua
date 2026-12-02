import type {IRPower} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

const resistance_status = {
    type: "gain_resistance" as const,
    value: '$attr_mod(owner, "con")',
}

//TODO finish power so that instead of an option there is a selection that includes ally and self
export const power: IRPower = {
    name: "Blessing of Battle",
    class: "Cleric",
    level: 1,
    description: "As you surge into battle, you invoke a minor defensive prayer to fortify yourself or an ally.",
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
        lvl_1: '$add({1W},$attr_mod(owner, "wis"))',
        lvl_21: '$add({2W},$attr_mod(owner, "wis"))',
    },
    roll: {
        attack: "wis",
        defense: "ac",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target",
            },
            {
                type: INSTRUCTION_TYPE.OPTIONS,
                options: [
                    {
                        text: "Yourself",
                        instructions: [
                            {
                                type: INSTRUCTION_TYPE.APPLY_STATUS,
                                target_label: "owner",
                                duration: "until_end_of_your_next_turn",
                                status: resistance_status,
                            },
                        ],
                    },
                    {
                        text: "Ally",
                        instructions: [
                            {
                                type: INSTRUCTION_TYPE.SELECT_TARGET,
                                targeting_type: "ranged",
                                target_type: "ally",
                                amount: 1,
                                distance: "5",
                                target_label: "blessed_ally",
                            },
                            {
                                type: INSTRUCTION_TYPE.APPLY_STATUS,
                                target_label: "blessed_ally",
                                duration: "until_end_of_your_next_turn",
                                status: resistance_status,
                            },
                        ],
                    },
                ],
            },
        ],
    },
}