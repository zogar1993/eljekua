import type {IRPower} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

const INFERNAL_WRATH_DAMAGE = {
    lvl_1: '$add({1d6}, $max($attr_mod(owner, "int"), $attr_mod(owner, "cha")))',
    lvl_11: '$add({2d6}, $max($attr_mod(owner, "int"), $attr_mod(owner, "cha")))',
    lvl_21: '$add({3d6}, $max($attr_mod(owner, "int"), $attr_mod(owner, "cha")))',
} as const

export const power: IRPower = {
    name: "Infernal Wrath",
    description: "You call upon the hellfire burning in your soul to punish your enemy.",
    type: {
        action: "free",
        cooldown: "encounter",
        attack: false,
    },
    targeting: {
        targeting_type: "custom",
        targets: "trigger_activator",
        target_type: "enemy",
    },
    damage: INFERNAL_WRATH_DAMAGE,
    effect: [
        {
            type: INSTRUCTION_TYPE.APPLY_DAMAGE,
            value: "primary_damage",
            target_label: "primary_target",
            damage_types: ["fire"],
        },
    ],
}