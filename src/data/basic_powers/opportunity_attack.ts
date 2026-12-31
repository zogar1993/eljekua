import type {PowerDefinition} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";

export const power: PowerDefinition = {
    name: "Opportunity Attack",
    type: {
        action: "opportunity",
        cooldown: "at-will",
        attack: true,
    },
    interception: {
        type: "interruption",
        intercepts: ["movement"],
        conditions: [
            `$is_lower_or_equal($distance(trigger_activator,trigger_owner),$opportunity_attack_range(trigger_owner))`,
            `$are_enemies(trigger_activator,trigger_owner)`,
        ],
    },
    effect: [
        {type: INSTRUCTION_TYPE.ADD_POWERS_AS_OPTIONS, creature: "owner", cost: "opportunity", filter: "melee_basic_attack"}
    ]
}