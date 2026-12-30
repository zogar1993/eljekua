import type {Creature} from "core/battlegrid/creatures/Creature";
import {cast_boolean, cast_number_resolved_expr, GameQueries} from "core/game_state/GameQueries";
import type {VMState} from "core/virtual_machine/VMState";
import type {ExprNumberResolved} from "core/virtual_machine/expressions/types";
import {add_numbers_resolved} from "core/virtual_machine/expressions/number_utils";
import {get_creature_half_level} from "core/character_sheet/get_creature_half_level";
import {get_creature_attribute_mod} from "core/character_sheet/get_creature_attribute_mod";
import {assert_is_included, assert_unreachable} from "stdlib/assert";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";

export const get_creature_defense = ({creature, defense_code}: {
    creature: Creature,
    defense_code: DefenseCode
}): ExprNumberResolved => {
    assert_is_included(defense_code, DEFENSES)
    const parts: Array<ExprNumberResolved> = [
        RESOLVED_BASE_10,
        get_creature_half_level(creature),
        get_creature_attribute_mod(creature, get_attribute_bonus_from_defense({creature, defense_code}))
    ]
    return {
        type: "number_resolved",
        value: parts.reduce((result, param) => param.value + result, 0),
        params: parts,
        description: defense_code
    }
}

export const get_creature_defense_for_attack = ({
                                                    defender,
                                                    defense_code,
                                                    attacker,
                                                    game_queries,
                                                    vm_state,
                                                }: {
    defender: Creature,
    defense_code: DefenseCode,
    attacker: Creature,
    game_queries: GameQueries,
    vm_state: VMState,
}): ExprNumberResolved => {
    const parts: Array<ExprNumberResolved> = [get_creature_defense({creature: defender, defense_code})]

    vm_state.add_scoped_instruction_frame({instructions: [], variables: {}})
    vm_state.set_variable(SYSTEM_KEYWORD.ATTACKER, {type: "creatures", value: [attacker]})

    for (const {rule} of defender.statuses.get("apply_defense_modifier")) {
        if (!rule.defenses.includes(defense_code)) continue
        vm_state.set_variables(rule.variables)
        if (!rule.conditions.every(condition => cast_boolean(game_queries.evaluate(condition)))) continue
        parts.push(cast_number_resolved_expr(game_queries.evaluate(rule.value)))
    }

    vm_state.pop_instruction_frame()

    return add_numbers_resolved(parts)
}
const get_attribute_bonus_from_defense = ({creature, defense_code}: {
    creature: Creature,
    defense_code: DefenseCode
}) => {
    switch (defense_code) {
        case "fortitude":
            return creature.data.attributes["str"] > creature.data.attributes["con"] ? "str" : "con"
        case "reflex":
            return creature.data.attributes["int"] > creature.data.attributes["dex"] ? "int" : "dex"
        case "will":
            return creature.data.attributes["wis"] > creature.data.attributes["cha"] ? "wis" : "cha"
        case "ac" :
            return creature.data.attributes["int"] > creature.data.attributes["dex"] ? "int" : "dex"
        default:
            return assert_unreachable(`defense_code '${defense_code}' is not valid`)
    }
}

const RESOLVED_BASE_10: ExprNumberResolved =
    Object.freeze({type: "number_resolved", value: 10, description: "base"})

export type DefenseCode = "ac" | "fortitude" | "reflex" | "will"

const DEFENSES: Array<DefenseCode> = ["ac", "fortitude", "reflex", "will"] as const