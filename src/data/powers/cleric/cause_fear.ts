import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

export const power: PowerDefinition = {
    name: "Cause Fear",
    class: "Cleric",
    level: 1,
    description: "Your holy symbol ignites with the fury of your god. Uncontrollable terror grips your enemy, causing it to instantly recoil.",
    keywords: ["Divine", "Fear", "Implement"],
    type: {
        action: "standard",
        cooldown: "encounter",
        attack: true,
    },
    targeting: {
        targeting_type: "ranged",
        target_type: "creature",
        amount: 1,
        distance: "10",
    },
    roll: {
        attack: "wis",
        defense: "will",
        hit: [
            {
                //TODO there may be a cleaner way to do this without arbitrary power names
                type: INSTRUCTION_TYPE.SAVE_VARIABLE,
                label: "cause_fear__forced_movement",
                power: {
                    name: "Flee",
                    type: {
                        action: "free",
                    },
                    targeting: {
                        targeting_type: "movement",
                        distance: '$add($speed(owner), $attr_mod(attacker, "cha"))',
                        destination_requirement: "$let($max($map(targets, x, $distance(x, attacker))), max_distance, $filter(targets, y, $equals($distance(y, attacker), max_distance)))",
                    },
                    effect: [
                        {
                            type: INSTRUCTION_TYPE.WALK,
                            target_label: "owner",
                            destination_label: "primary_target",
                        }
                    ],
                },
            },
            {
                type: INSTRUCTION_TYPE.EXECUTE_POWER,
                power_label: "cause_fear__forced_movement",
                initialization: [
                    {from_label: "primary_target", to_label: "owner"},
                    {from_label: "owner", to_label: "attacker"},
                ],
            }
        ],
    },
}