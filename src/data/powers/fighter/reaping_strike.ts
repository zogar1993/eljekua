import {INSTRUCTION_TYPE_DEFINITION, type PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

export const power: PowerDefinition = {
    name: "Reaping Strike",
    description: "You punctuate your scything attacks with wicked jabs and small cutting blows that slip through your enemy's defenses.",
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
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target"
            },
        ],
        miss: [
            {
                type: INSTRUCTION_TYPE_DEFINITION.CONDITION,
                condition: `$equipped(owner,"two-handed")`,
                instructions_true: [
                    {
                        type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                        value: `$attr_mod(owner, "str")`,
                        target_label: "primary_target"
                    },
                ],
                instructions_false: [
                    {
                        type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                        value: `$attr_mod(owner, "str")`,
                        target_label: "primary_target",
                        half_damage: true
                    },
                ]
            },
        ]
    },
}