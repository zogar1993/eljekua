import {cast_boolean} from "core/game_state/GameQueries";
import type {GameQueries} from "core/game_state/GameQueries";
import type {Creature} from "core/battlegrid/creatures/Creature";
import type {AstNode} from "core/expressions/parser/nodes/AstNode";
import type {Expr} from "core/virtual_machine/expressions/types";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import type {VMState} from "core/virtual_machine/VMState";

export const evaluate_creature_rule_conditions = ({
    rule,
    attacker,
    game_queries,
    vm_state,
}: {
    rule: {conditions: Array<AstNode>, variables: Record<string, Expr>}
    attacker: Creature
    game_queries: GameQueries
    vm_state: VMState
}): boolean => {

    //TODO This attacker can possibly be moved up. check callers if they really need this
    vm_state.set_variables(rule.variables)
    vm_state.set_variable(SYSTEM_KEYWORD.ATTACKER, {type: "creatures", value: [attacker]})
    return rule.conditions.every(condition => cast_boolean(game_queries.evaluate(condition)))
}