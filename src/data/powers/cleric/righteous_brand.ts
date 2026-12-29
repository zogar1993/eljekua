import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

export const power: PowerDefinition = {
    name: "Righteous Brand",
    class: "Cleric",
    level: 1,
    description: "You smite your foe with your weapon and brand it with a ghostly, glowing symbol of your deity's anger. By naming one of your allies when the symbol appears, you add divine power to that ally's attacks against the branded foe.",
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
                targeting_type: "ranged",
                target_type: "ally",
                amount: 1,
                distance: "5",
                target_label: "branded_ally",
            },
            {
                type: INSTRUCTION_TYPE.APPLY_STATUS,
                target_label: "branded_ally",
                duration: "until_end_of_your_next_turn",
                variables: {afflicted_creature: "primary_target"},
                conditions: [
                    "$includes(afflicted_creature, defender)",
                    '$equals($targeting_type(current_power), "melee")',
                ],
                status: {
                    type: "gain_attack_bonus",
                    value: 3,
                },
            },
        ],
    },
}