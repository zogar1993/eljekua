import type {DefenseCode} from "core/character_sheet/get_creature_defense";
import type {AstNode} from "core/expressions/parser/nodes/AstNode";
import type {Expr, ExprNumberResolved} from "core/virtual_machine/expressions/types";

export type CreatureRuleScope = {
    conditions: Array<AstNode>
    variables: Record<string, Expr>
}

export type CreatureRule =
    CreatureRuleGrantCombatAdvantage |
    CreatureRuleGainResistance |
    CreatureRuleGainVulnerability |
    CreatureRuleGainAttackBonus |
    CreatureRuleGainDefenseBonus |
    CreatureRuleSlowed |
    CreatureRuleRestrictTargeting

export type CreatureRuleSlowed = CreatureRuleScope & {
    type: "slowed"
}

export type CreatureRuleGrantCombatAdvantage = CreatureRuleScope & {
    type: "grant_combat_advantage"
}

export type CreatureRuleGainResistance = CreatureRuleScope & {
    type: "gain_resistance"
    value: ExprNumberResolved
    against_damage_types: Array<string> | null
}

export type CreatureRuleGainVulnerability = CreatureRuleScope & {
    type: "gain_vulnerability"
    value: ExprNumberResolved
    against_damage_types: Array<string> | null
}

export type CreatureRuleGainAttackBonus = CreatureRuleScope & {
    type: "gain_attack_bonus"
    value: ExprNumberResolved
}

export type CreatureRuleGainDefenseBonus = CreatureRuleScope & {
    type: "gain_defense_bonus"
    value: ExprNumberResolved
    defense: DefenseCode
}

export type CreatureRuleRestrictTargeting = CreatureRuleScope & {
    type: "restrict_targeting"
    targetable_when: AstNode
}

export type CreatureRuleDamageModifier = CreatureRuleGainResistance | CreatureRuleGainVulnerability

//TODO check if these are needed or only for test
export const create_gain_resistance_rule = (value: number, ...against_damage_types: Array<string>): CreatureRuleGainResistance => ({
    type: "gain_resistance",
    value: {type: "number_resolved", value, description: "gain resistance"},
    conditions: [],
    variables: {},
    against_damage_types: against_damage_types.length > 0 ? against_damage_types : null,
})

export const create_gain_vulnerability_rule = (value: number, ...against_damage_types: Array<string>): CreatureRuleGainVulnerability => ({
    type: "gain_vulnerability",
    value: {type: "number_resolved", value, description: "gain vulnerability"},
    conditions: [],
    variables: {},
    against_damage_types: against_damage_types.length > 0 ? against_damage_types : null,
})

export const creature_rule_applies_to_damage_type = (
    rule: CreatureRuleDamageModifier,
    damage_type: string | null,
): boolean => {
    if (damage_type === null)
        return rule.against_damage_types === null
    return rule.against_damage_types === null || rule.against_damage_types.includes(damage_type)
}