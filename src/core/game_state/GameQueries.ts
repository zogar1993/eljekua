import type {AstNode} from "core/expressions/parser/nodes/AstNode";
import type {Expr, ExprNumber, ExprNumberResolved} from "core/virtual_machine/expressions/types";
import type {GameState} from "core/game_state/GameState";
import type {Creature} from "core/battlegrid/creatures/Creature";
import type {Position} from "core/battlegrid/Position";
import type {Power} from "core/expressions/parser/transform_power_ir_into_vm_representation";
import type {HitStatus} from "core/virtual_machine/expressions/constants/HitStatus";
import {evaluate_ast} from "core/virtual_machine/expressions/evaluators/evaluate_ast";
import {assert_has_length_one, assert_unreachable} from "stdlib/assert";

export const create_game_queries = ({game_state}: {
    game_state: GameState
}) => {
    const game_queries = {
        // This is called "evaluate" instead of "interpret"
        // to distinguish the expressions that evaluate to a value
        // from the interpreting of instructions that affect the game context.
        evaluate: (node: AstNode) => evaluate_ast({node, game_state, game_queries}),
    }
    return game_queries;
}

export type GameQueries = ReturnType<typeof create_game_queries>

const throw_could_not_cast = ({expr, to}: { expr: Expr, to: string }): never =>
    assert_unreachable(`Could not cast expression '${expr.type}' to '${to}'`)

export const cast_creature = (expr: Expr): Creature => {
    if (expr.type === "creatures") {
        assert_has_length_one(expr.value)
        return expr.value[0]
    }
    return throw_could_not_cast({expr, to: "creatures"})
}

export const cast_creatures = (expr: Expr): Array<Creature> => {
    if (expr.type === "creatures") return expr.value
    return throw_could_not_cast({expr, to: "creatures"})
}

export const cast_position = (expr: Expr): Position => {
    if (expr.type === "positions") {
        assert_has_length_one(expr.value)
        return expr.value[0]
    }
    if (expr.type === "creatures") {
        assert_has_length_one(expr.value)
        return expr.value[0].data.position
    }
    return throw_could_not_cast({expr, to: "position"})
}

export const cast_positions = (expr: Expr): Array<Position> => {
    if (expr.type === "positions") return expr.value
    if (expr.type === "creatures") return expr.value.map(creature => creature.data.position)
    return throw_could_not_cast({expr, to: "positions"})
}

export const cast_collection = (expr: Expr): Array<Expr> => {
    if (expr.type === "creatures")
        return expr.value.map(creature => ({type: "creatures", value: [creature]}))
    if (expr.type === "positions")
        return expr.value.map(position => ({type: "positions", value: [position]}))
    if (expr.type === "numbers")
        return expr.value
    return throw_could_not_cast({expr, to: "collection"})
}

export const cast_numbers_resolved = (expr: Expr): Array<ExprNumberResolved> => {
    if (expr.type === "numbers") return expr.value
    if (expr.type === "number_resolved") return [expr]
    return throw_could_not_cast({expr, to: "numbers"})
}

export const cast_number = (expr: Expr): number => {
    if (expr.type === "number_resolved") return expr.value
    return throw_could_not_cast({expr, to: "number_resolved"})
}

export const cast_number_expr = (expr: Expr): ExprNumber => {
    if (expr.type === "number_resolved") return expr
    if (expr.type === "number_unresolved") return expr
    return throw_could_not_cast({expr, to: "number"})
}

export const cast_boolean = (expr: Expr): boolean => {
    if (expr.type === "boolean") return expr.value
    return throw_could_not_cast({expr, to: "boolean"})
}

export const cast_string = (expr: Expr): string => {
    if (expr.type === "string") return expr.value
    return throw_could_not_cast({expr, to: "string"})
}

export const cast_power = (expr: Expr): Power => {
    if (expr.type === "power") return expr.value
    return throw_could_not_cast({expr, to: "power"})
}

export const cast_number_resolved_expr = (expr: Expr): ExprNumberResolved => {
    if (expr.type === "number_resolved") return expr
    return throw_could_not_cast({expr, to: "number"})
}

export const cast_attack_rolls = (expr: Expr): Map<Creature, HitStatus> => {
    if (expr.type === "attack_rolls") return expr.value
    return throw_could_not_cast({expr, to: "attack_rolls"})
}

export const cast_attack_d20_rolls = (expr: Expr): Map<Creature, number> => {
    if (expr.type === "attack_d20_rolls") return expr.value
    return throw_could_not_cast({expr, to: "attack_d20_rolls"})
}
