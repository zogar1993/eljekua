import type {
    CreatureRuleGainDamageRollBonus,
    CreatureRuleGainResistance,
    CreatureRuleGainVulnerability,
} from "core/battlegrid/creatures/creature_rule";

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

export const create_gain_damage_roll_bonus_rule = (value: number): CreatureRuleGainDamageRollBonus => ({
    type: "gain_damage_roll_bonus",
    value: {type: "number_resolved", value, description: "gain damage roll bonus"},
    conditions: [],
    variables: {},
    consume_on_trigger: false,
})