import {cast_creature, cast_string} from "core/game_state/GameQueries";
import type {ExprNumberResolved} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {assert_parameters_amount_equals} from "core/virtual_machine/expressions/asserts";
import {get_creature_skill} from "core/character_sheet/get_creature_skill";
import {SKILL_CODES, type SkillCode} from "core/character_sheet/skills";
import {assert_is_included} from "stdlib/assert";

export const evaluate_function_skill = ({node, game_queries}: EvaluateAstProps<AstNodeFunction>): ExprNumberResolved => {
    assert_parameters_amount_equals(node, 2)

    const creature = cast_creature(game_queries.evaluate(node.parameters[0]))
    const skill_code = cast_string(game_queries.evaluate(node.parameters[1]))

    assert_is_included(skill_code, SKILL_CODES)

    return get_creature_skill({creature, skill_code: skill_code as SkillCode})
}
