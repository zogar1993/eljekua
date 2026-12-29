import {cast_boolean} from "core/game_state/GameQueries";
import type {GameQueries} from "core/game_state/GameQueries";
import type {Creature} from "core/battlegrid/creatures/Creature";
import type {CreatureRuleScope} from "core/battlegrid/creatures/creature_rule";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import type {VMState} from "core/virtual_machine/VMState";

export const evaluate_creature_rule_conditions = ({
    rule,
    attacker,
    game_queries,
    vm_state,
}: {
    rule: CreatureRuleScope
    attacker: Creature
    game_queries: GameQueries
    vm_state: VMState
}): boolean => {
    //TODO P0 This attacker can possibly be moved up. check callers if they really need this
    vm_state.add_scoped_instruction_frame({instructions: [], variables: rule.variables})
    vm_state.set_variable(SYSTEM_KEYWORD.ATTACKER, {type: "creatures", value: [attacker]})
    const result = rule.conditions.every(condition => cast_boolean(game_queries.evaluate(condition)))
    vm_state.pop_instruction_frame()
    return result
}