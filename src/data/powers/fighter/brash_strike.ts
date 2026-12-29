import {INSTRUCTION_TYPE_DEFINITION, type PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

export const power: PowerDefinition = {
    name: "Brash Strike",
    description: "With a battle cry, you throw your whole body behind your attack.",
    type: {
        action: "standard",
        cooldown: "at-will",
        attack: true,
    },
    targeting: {
        targeting_type: "melee_weapon",
        target_type: "creature",
        amount: 1
    },
    damage: '$add({1W},$attr_mod(owner, "str"))',
    roll: {
        attack: "$add(str,2)",
        defense: "ac",
        hit: [
            {
                type: INSTRUCTION_TYPE_DEFINITION.CONDITION,
                condition: `$or($equipped(owner, "hammer"), $equipped(owner, "axe"), $equipped(owner, "mace"))`,
                instructions_true: [
                    {
                        type: INSTRUCTION_TYPE.SAVE_VARIABLE,
                        value: '$add($attr_mod(owner, "con"), primary_target)',
                        label: "primary_target"
                    },
                ]
            },
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target"
            }
        ],
    },
    effect: [
        {
            type: INSTRUCTION_TYPE.APPLY_STATUS,
            target_label: "owner",
            duration: "until_start_of_your_next_turn",
            variables: {afflicted_creature: "primary_target"},
            conditions: ["$includes(afflicted_creature, attacker)"],
            status: {
                type: "grant_combat_advantage",
            }
        }
    ]
}