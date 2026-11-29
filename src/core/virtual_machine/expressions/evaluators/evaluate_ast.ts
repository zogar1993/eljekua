import type {Expr} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import {evaluate_number} from "core/virtual_machine/expressions/evaluators/evaluate_number";
import {evaluate_string} from "core/virtual_machine/expressions/evaluators/evaluate_string";
import {evaluate_weapon} from "core/virtual_machine/expressions/evaluators/evaluate_weapon";
import {evaluate_dice} from "core/virtual_machine/expressions/evaluators/evaluate_dice";
import {evaluate_keyword} from "core/virtual_machine/expressions/evaluators/evaluate_keyword";
import {evaluate_function} from "core/virtual_machine/expressions/evaluators/function/evaluate_function";
import {create_game_queries} from "core/game_state/GameQueries";
import {assert_unreachable} from "stdlib/assert";

export const evaluate_ast = ({node, ...props}: EvaluateAstProps): Expr => {
    switch (node.type) {
        case "number":
            return evaluate_number({node, ...props})
        case "string":
            return evaluate_string({node, ...props})
        case "weapon":
            return evaluate_weapon({node, ...props})
        case "dice":
            return evaluate_dice({node, ...props})
        case "keyword":
            return evaluate_keyword({node, ...props})
        case "function":
            return evaluate_function({node, ...props})
        default:
            assert_unreachable(`evaluator for type '${(node as { type: string }).type}' does not exist`)
    }
}
