import {cast_number} from "core/game_state/GameQueries";
import type {Expr, ExprCreatures, ExprNumberResolved, ExprPositions} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {assert, assert_unreachable} from "stdlib/assert";

const get_collection_length = (expr: Expr): number => {
    if (expr.type === "creatures") return expr.value.length
    if (expr.type === "positions") return expr.value.length
    if (expr.type === "numbers") return expr.value.length
    return assert_unreachable(`get_by_index expects a collection expression but got '${expr.type}'`)
}

export const evaluate_function_get_by_index = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): Expr => {
    assert_parameters_amount_equals(node, 2)

    const collection = game_queries.evaluate(node.parameters[0])
    const index = cast_number(game_queries.evaluate(node.parameters[1]))
    const length = get_collection_length(collection)
    assert(index >= 0 && index < length, () => `index ${index} is out of bounds`)

    if (collection.type === "creatures") {
        const result: ExprCreatures = {
            type: "creatures",
            value: [collection.value[index]!],
        }
        return result
    }
    if (collection.type === "numbers") {
        const result: ExprNumberResolved = collection.value[index]!
        return result
    }
    if (collection.type === "positions") {
        const result: ExprPositions = {
            type: "positions",
            value: [collection.value[index]!],
        }
        return result
    }

    return assert_unreachable(`get_by_index expects a collection expression but got '${collection.type}'`)
}