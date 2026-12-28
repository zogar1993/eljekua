import type {DefenseCode} from "core/character_sheet/get_creature_defense";
import type {AstNode} from "core/expressions/parser/nodes/AstNode";
import type {Expr, ExprNumberResolved} from "core/virtual_machine/expressions/types";
import type {Instruction} from "core/virtual_machine/instructions/instructions";

export type CreatureRuleScope = {
    conditions: Array<AstNode>
    variables: Record<string, Expr>
}

export type CreatureRule =
    CreatureRuleGrantCombatAdvantage |
    CreatureRuleGainResistance |
    CreatureRuleGainVulnerability |
    CreatureRuleGainAttackBonus |
    CreatureRuleGainDamageRollBonus |
    CreatureRuleApplyDefenseModifier |
    CreatureRuleTriggerInstructions |
    CreatureRuleSlowed |
    CreatureRuleMarked |
    CreatureRuleRestrictTargeting

export type CreatureRuleSlowed = CreatureRuleScope & {
    type: "slowed"
}

export type CreatureRuleGrantCombatAdvantage = CreatureRuleScope & {
    type: "grant_combat_advantage"
}

export type CreatureRuleGainResistance = CreatureRuleScope & {
    type: "gain_resistance"
    value: AstNode
    against_damage_types: Array<string> | null
}

export type CreatureRuleGainVulnerability = CreatureRuleScope & {
    type: "gain_vulnerability"
    value: AstNode
    against_damage_types: Array<string> | null
}

export type CreatureRuleGainAttackBonus = CreatureRuleScope & {
    type: "gain_attack_bonus"
    value: AstNode
    name?: string
}

export type CreatureRuleGainDamageRollBonus = CreatureRuleScope & {
    type: "gain_damage_roll_bonus"
    value: ExprNumberResolved
    consume_on_trigger: boolean
}

export type CreatureRuleApplyDefenseModifier = CreatureRuleScope & {
    type: "apply_defense_modifier"
    value: ExprNumberResolved
    defenses: Array<DefenseCode>
}

export const CREATURE_RULE_TRIGGER = {
    ON_BEING_HIT: "on_being_hit",
    ON_ATTACK: "on_attack",
} as const

export type CreatureRuleTrigger = typeof CREATURE_RULE_TRIGGER[keyof typeof CREATURE_RULE_TRIGGER]

export type CreatureRuleTriggerInstructions = CreatureRuleScope & {
    type: "trigger_instructions"
    trigger: CreatureRuleTrigger
    consume_on_trigger: boolean
    instructions: Array<Instruction>
}

export type CreatureRuleMarked = CreatureRuleScope & {
    type: "marked"
}

export type CreatureRuleRestrictTargeting = CreatureRuleScope & {
    type: "restrict_targeting"
    targetable_when: AstNode
}

export type CreatureRuleDamageModifier = CreatureRuleGainResistance | CreatureRuleGainVulnerability

export const creature_rule_applies_to_damage_type = (
    rule: CreatureRuleDamageModifier,
    damage_type: string | null,
): boolean => {
    if (damage_type === null)
        return rule.against_damage_types === null
    return rule.against_damage_types === null || rule.against_damage_types.includes(damage_type)
}