import type {Expr} from "core/virtual_machine/expressions/types";
import type {EvaluateAstProps} from "core/virtual_machine/expressions/evaluators/EvaluateAstProps";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {FUNCTION_NAME} from "core/expressions/function_names";
import {assert_unreachable} from "stdlib/assert";
import {evaluate_function_add} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_add";
import {evaluate_function_multiply} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_multiply";
import {
    evaluate_function_equipped
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_equipped";
import {evaluate_function_not} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_not";
import {
    evaluate_function_not_equals
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_not_equals";
import {
    evaluate_function_equals
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_equals";
import {
    evaluate_function_has_valid_targeting
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_has_valid_targeting";
import {evaluate_function_or} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_or";
import {evaluate_function_exists} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_exists";
import {
    evaluate_function_is_greater_or_equal
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_is_greater_or_equal";
import {
    evaluate_function_can_expend_action_type
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_can_expend_action_type";
import {
    evaluate_function_can_expend_power
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_can_expend_power";
import {evaluate_function_and} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_and";
import {evaluate_function_any} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_any";
import {
    evaluate_function_is_lower_or_equal
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_is_lower_or_equal";
import {
    evaluate_function_distance
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_distance";
import {
    evaluate_function_opportunity_attack_range,
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_opportunity_attack_range";
import {
    evaluate_function_are_enemies
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_are_enemies";
import {
    evaluate_function_has_combat_advantage
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_has_combat_advantage";
import {
    evaluate_function_is_ally
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_is_ally";
import {
    evaluate_function_is_monster_template
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_is_monster_template";
import {
    evaluate_function_has_action_type_available
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_has_action_type_available";
import {
    evaluate_function_creature_by_id
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_creature_by_id";
import {
    evaluate_function_is_greater
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_is_greater";
import {
    evaluate_function_is_lower
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_is_lower";
import {
    evaluate_function_attack_roll_resolution_mode_is
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_attack_roll_resolution_mode_is";
import {
    evaluate_function_adjacent_creatures
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_adjacent_creatures";
import {
    evaluate_function_active_creatures
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_active_creatures";
import {
    evaluate_function_is_race
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_is_race";
import {
    evaluate_function_is_bloodied
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_is_bloodied";
import {evaluate_function_count} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_count";
import {
    evaluate_function_get_by_index
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_get_by_index";
import {
    evaluate_function_filter_creatures
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_filter_creatures";
import {
    evaluate_function_filter
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_filter";
import {
    evaluate_function_let
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_let";
import {
    evaluate_function_map
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_map";
import {
    evaluate_function_min
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_min";
import {
    evaluate_function_max
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_max";
import {
    evaluate_function_level
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_level";
import {
    evaluate_function_half_level
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_half_level";
import {
    evaluate_function_attr_mod
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_attr_mod";
import {
    evaluate_function_attr_mod_lvl
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_attr_mod_lvl";
import {
    evaluate_function_template_name
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_template_name";
import {
    evaluate_function_speed
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_speed";
import {
    evaluate_function_position
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_position";
import {
    evaluate_function_skill
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_skill";
import {
    evaluate_function_share_surface
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_share_surface";
import {
    evaluate_function_size
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_size";
import {
    evaluate_function_targeting_type
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_targeting_type";
import {
    evaluate_function_includes
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_includes";
import {
    evaluate_function_union
} from "core/virtual_machine/expressions/evaluators/function/evaluate_function_union";

export const evaluate_function = ({node, game_state, game_queries}: EvaluateAstProps<AstNodeFunction>): Expr => {
    switch (node.name) {
        case FUNCTION_NAME.ADD:
            return evaluate_function_add({node, game_state, game_queries})
        case FUNCTION_NAME.MULTIPLY:
            return evaluate_function_multiply({node, game_state, game_queries})
        case FUNCTION_NAME.EXISTS:
            return evaluate_function_exists({node, game_state, game_queries})
        case FUNCTION_NAME.EQUIPPED:
            return evaluate_function_equipped({node, game_state, game_queries})
        case FUNCTION_NAME.HAS_ACTION_TYPE_AVAILABLE:
            return evaluate_function_has_action_type_available({node, game_state, game_queries})
        case FUNCTION_NAME.NOT:
            return evaluate_function_not({node, game_state, game_queries})
        case FUNCTION_NAME.NOT_EQUALS:
            return evaluate_function_not_equals({node, game_state, game_queries})
        case FUNCTION_NAME.EQUALS:
            return evaluate_function_equals({node, game_state, game_queries})
        case FUNCTION_NAME.HAS_VALID_TARGETING:
            return evaluate_function_has_valid_targeting({node, game_state, game_queries})
        case FUNCTION_NAME.ARE_ENEMIES:
            return evaluate_function_are_enemies({node, game_state, game_queries})
        case FUNCTION_NAME.HAS_COMBAT_ADVANTAGE:
            return evaluate_function_has_combat_advantage({node, game_state, game_queries})
        case FUNCTION_NAME.IS_ALLY:
            return evaluate_function_is_ally({node, game_state, game_queries})
        case FUNCTION_NAME.IS_MONSTER_TEMPLATE:
            return evaluate_function_is_monster_template({node, game_state, game_queries})
        case FUNCTION_NAME.CAN_EXPEND_ACTION_TYPE:
            return evaluate_function_can_expend_action_type({node, game_state, game_queries})
        case FUNCTION_NAME.CAN_EXPEND_POWER:
            return evaluate_function_can_expend_power({node, game_state, game_queries})
        case FUNCTION_NAME.DISTANCE:
            return evaluate_function_distance({node, game_state, game_queries})
        case FUNCTION_NAME.OPPORTUNITY_ATTACK_RANGE:
            return evaluate_function_opportunity_attack_range({node, game_state, game_queries})
        case FUNCTION_NAME.OR:
            return evaluate_function_or({node, game_state, game_queries})
        case FUNCTION_NAME.AND:
            return evaluate_function_and({node, game_state, game_queries})
        case FUNCTION_NAME.ANY:
            return evaluate_function_any({node, game_state, game_queries})
        case FUNCTION_NAME.IS_GREATER_OR_EQUAL:
            return evaluate_function_is_greater_or_equal({node, game_state, game_queries})
        case FUNCTION_NAME.IS_LOWER_OR_EQUAL:
            return evaluate_function_is_lower_or_equal({node, game_state, game_queries})
        case FUNCTION_NAME.IS_GREATER:
            return evaluate_function_is_greater({node, game_state, game_queries})
        case FUNCTION_NAME.IS_LOWER:
            return evaluate_function_is_lower({node, game_state, game_queries})
        case FUNCTION_NAME.CREATURE_BY_ID:
            return evaluate_function_creature_by_id({node, game_state, game_queries})
        case FUNCTION_NAME.ATTACK_ROLL_RESOLUTION_MODE_IS:
            return evaluate_function_attack_roll_resolution_mode_is({node, game_state, game_queries})
        case FUNCTION_NAME.ADJACENT_CREATURES:
            return evaluate_function_adjacent_creatures({node, game_state, game_queries})
        case FUNCTION_NAME.ACTIVE_CREATURES:
            return evaluate_function_active_creatures({node, game_state, game_queries})
        case FUNCTION_NAME.IS_RACE:
            return evaluate_function_is_race({node, game_state, game_queries})
        case FUNCTION_NAME.IS_BLOODIED:
            return evaluate_function_is_bloodied({node, game_state, game_queries})
        case FUNCTION_NAME.COUNT:
            return evaluate_function_count({node, game_state, game_queries})
        case FUNCTION_NAME.GET_BY_INDEX:
            return evaluate_function_get_by_index({node, game_state, game_queries})
        case FUNCTION_NAME.FILTER_CREATURES:
            return evaluate_function_filter_creatures({node, game_state, game_queries})
        case FUNCTION_NAME.FILTER:
            return evaluate_function_filter({node, game_state, game_queries})
        case FUNCTION_NAME.LET:
            return evaluate_function_let({node, game_state, game_queries})
        case FUNCTION_NAME.MAP:
            return evaluate_function_map({node, game_state, game_queries})
        case FUNCTION_NAME.MIN:
            return evaluate_function_min({node, game_state, game_queries})
        case FUNCTION_NAME.MAX:
            return evaluate_function_max({node, game_state, game_queries})
        case FUNCTION_NAME.LEVEL:
            return evaluate_function_level({node, game_state, game_queries})
        case FUNCTION_NAME.HALF_LEVEL:
            return evaluate_function_half_level({node, game_state, game_queries})
        case FUNCTION_NAME.ATTR_MOD:
            return evaluate_function_attr_mod({node, game_state, game_queries})
        case FUNCTION_NAME.ATTR_MOD_LVL:
            return evaluate_function_attr_mod_lvl({node, game_state, game_queries})
        case FUNCTION_NAME.TEMPLATE_NAME:
            return evaluate_function_template_name({node, game_state, game_queries})
        case FUNCTION_NAME.SPEED:
            return evaluate_function_speed({node, game_state, game_queries})
        case FUNCTION_NAME.POSITION:
            return evaluate_function_position({node, game_state, game_queries})
        case FUNCTION_NAME.SKILL:
            return evaluate_function_skill({node, game_state, game_queries})
        case FUNCTION_NAME.SIZE:
            return evaluate_function_size({node, game_state, game_queries})
        case FUNCTION_NAME.SHARE_SURFACE:
            return evaluate_function_share_surface({node, game_state, game_queries})
        case FUNCTION_NAME.TARGETING_TYPE:
            return evaluate_function_targeting_type({node, game_state, game_queries})
        case FUNCTION_NAME.INCLUDES:
            return evaluate_function_includes({node, game_state, game_queries})
        case FUNCTION_NAME.UNION:
            return evaluate_function_union({node, game_state, game_queries})
        default:
            assert_unreachable(`function name '${node.name}' not supported when evaluating node`)
    }
}
