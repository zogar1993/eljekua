import {to_ast} from "core/expressions/parser/to_ast";
import type {CreatureRule} from "core/battlegrid/creatures/creature_rule";
import type {Modifier} from "core/battlegrid/creatures/Modifier";
import type {IRCreatureRule, IRModifier} from "core/types";
import {assert_unreachable} from "stdlib/assert";

export const transform_creature_rule = (rule: IRCreatureRule): CreatureRule => {
    return transform_ir_creature_rule(rule)
}

export const transform_ir_creature_rule = (rule: IRCreatureRule): CreatureRule => {
    if (rule.type === "restrict_targeting") {
        return {
            type: "restrict_targeting",
            targetable_when: to_ast(rule.targetable_when),
            conditions: [],
            variables: {},
        }
    }
    if (rule.type === "gain_resistance") {
        return {
            type: "gain_resistance",
            value: to_ast(rule.value),
            against_damage_types: rule.against_damage_types,
            conditions: [],
            variables: {},
        }
    }
    if (rule.type === "gain_attack_bonus") {
        return {
            type: "gain_attack_bonus",
            value: {type: "number_resolved", value: rule.value, description: "gain attack bonus"},
            conditions: (rule.conditions ?? []).map(condition => to_ast(condition)),
            variables: {},
        }
    }
    return assert_unreachable(`could not transform ir creature rule '${JSON.stringify(rule)}'`)
}

export const transform_modifier = (modifier: IRModifier): Modifier => ({
    name: modifier.name,
    type: modifier.type,
    value: to_ast(modifier.value),
})