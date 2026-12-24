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
    CreatureRuleOnHit |
    CreatureRuleOnAttack |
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

export type CreatureRuleGainDamageRollBonus = CreatureRuleScope & {
    type: "gain_damage_roll_bonus"
    value: ExprNumberResolved
    consume_on_trigger: boolean
}

//TODO may split this back into gain resistance and gain vulnerability
export type CreatureRuleApplyDefenseModifier = CreatureRuleScope & {
    type: "apply_defense_modifier"
    value: ExprNumberResolved
    defenses: Array<DefenseCode>
}

export type CreatureRuleOnHit = CreatureRuleScope & {
    type: "on_hit"
    consume_on_trigger: boolean
    instructions: Array<Instruction>
}

export type CreatureRuleOnAttack = CreatureRuleScope & {
    type: "on_attack"
    consume_on_trigger: boolean
    instructions: Array<Instruction>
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