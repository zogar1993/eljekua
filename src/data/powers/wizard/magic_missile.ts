import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";

export const power: PowerDefinition = {
    name: "Magic Missile",
    type: {
        action: "standard",
        cooldown: "at-will",
        attack: true,
    },
    targeting: {
        targeting_type: "ranged",
        target_type: "creature",
        amount: 1,
        distance: "20"
    },
    damage: '$add(2,$attr_mod(owner, "int"))',
    effect: [
        {
            type: INSTRUCTION_TYPE.SET_HIT_STATUS,
            target_label: "primary_target",
            status: HIT_STATUS.HIT,
        },
        {
            type: INSTRUCTION_TYPE.APPLY_DAMAGE,
            value: "primary_damage",
            target_label: "primary_target",
            damage_types: ["force"]
        }
    ]
}