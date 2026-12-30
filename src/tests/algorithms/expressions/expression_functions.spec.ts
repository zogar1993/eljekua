import type {Position} from "core/battlegrid/Position";
import {ATTRIBUTES} from "core/character_sheet/attributes";
import {compile_power} from "core/compiler/compile_power";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";
import {
    cast_boolean,
    cast_creature,
    cast_creatures,
    cast_number,
    cast_numbers_resolved,
    cast_positions,
    cast_string,
} from "core/game_state/GameQueries";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {to_hit_status_number} from "core/virtual_machine/expressions/hit_status_utils";
import type {ExprNumbers} from "core/virtual_machine/expressions/types";
import {
    ADJACENT_TO_ISOLATED_POSITION,
    create_expression_test_context,
    IRRELEVANT_POSITIONS,
    ISOLATED_POSITION,
} from "tests/utils/create_expression_test_context";

const DISTANT_POSITION = {x: 6, y: 3, footprint: 1} as const satisfies Position

const get_number_values = (
    expression: string,
    evaluate_expression: ReturnType<typeof create_expression_test_context>["evaluate_expression"],
) => cast_numbers_resolved(evaluate_expression(expression)).map(number => number.value)

const bind_numbers = (game_state: ReturnType<typeof create_expression_test_context>["game_state"], value: ExprNumbers["value"]) => {
    game_state.vm_state.set_variable("numbers", {type: "numbers", value})
}

const MELEE_POWER = compile_power({
    name: "Strike",
    type: {action: "standard", cooldown: "at-will", attack: true},
    targeting: {targeting_type: "melee_weapon", target_type: "enemy", amount: 1},
    roll: {
        attack: "0",
        defense: "ac",
        hit: [{type: "apply_damage", value: "1", target_label: "primary_target"}],
    },
})

describe("$active_creatures", () => {
    test("returns every creature in the game", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const first = create_test_creature({name: "first"})
        const second = create_test_creature({name: "second"})

        expect(cast_creatures(evaluate_expression("$active_creatures()"))).toEqual([first, second])
    })
})

describe("$and", () => {
    test("is true when every parameter is true", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression('$and($equals(1, 1), $equals("a", "a"))'))).toBe(true)
    })

    test("is false when any parameter is false", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression("$and($equals(1, 1), $equals(1, 2))"))).toBe(false)
    })

    test("throws when a parameter is not a boolean", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(() => evaluate_expression("$and($add(1, 1), $equals(1, 1))")).toThrow(/Expected all '\$and\(\)' parameters to evaluate to booleans/)
    })
})

describe("$any", () => {
    test("is true when any creature satisfies the condition", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        const owner = create_test_creature({name: "owner", position: ISOLATED_POSITION, team: 1})
        create_test_creature({name: "ally", position: ADJACENT_TO_ISOLATED_POSITION, team: 1})
        bind_owner(owner)

        expect(cast_boolean(evaluate_expression(
            "$any($adjacent_creatures(owner), $is_ally(owner, filter_creature))",
        ))).toBe(true)
    })

    test("is false when no creature satisfies the condition", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner", position: ISOLATED_POSITION}))

        expect(cast_boolean(evaluate_expression(
            "$any($adjacent_creatures(owner), $is_ally(owner, filter_creature))",
        ))).toBe(false)
    })
})

describe("$attack_roll_resolution_mode_is", () => {
    test("is true when the setting matches", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression(
            `$attack_roll_resolution_mode_is("${ATTACK_ROLL_RESOLUTION_MODE.RIGGED_ROLL}")`,
        ))).toBe(true)
    })

    test("is false when the setting does not match", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression(
            `$attack_roll_resolution_mode_is("${ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS}")`,
        ))).toBe(false)
    })
})

describe("$attr_mod", () => {
    test("returns the creature's attribute modifier", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        const owner = create_test_creature({
            name: "owner",
            attributes: Object.fromEntries(Object.values(ATTRIBUTES).map(attribute => [attribute, 14])) as ReturnType<
                typeof create_test_creature
            >["data"]["attributes"],
        })
        bind_owner(owner)

        expect(cast_number(evaluate_expression('$attr_mod(owner, "str")'))).toBe(2)
    })
})

describe("$attr_mod_lvl", () => {
    test("returns half level plus the attribute modifier", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        const owner = create_test_creature({
            name: "owner",
            level: 5,
            attributes: Object.fromEntries(Object.values(ATTRIBUTES).map(attribute => [attribute, 14])) as ReturnType<
                typeof create_test_creature
            >["data"]["attributes"],
        })
        bind_owner(owner)

        expect(cast_number(evaluate_expression('$attr_mod_lvl(owner, "str")'))).toBe(4)
    })
})

describe("$can_expend_action_type", () => {
    test("is true when the creature has the action available", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        const owner = create_test_creature({name: "owner"})
        owner.available_actions.push("standard")
        bind_owner(owner)

        expect(cast_boolean(evaluate_expression('$can_expend_action_type(owner, "standard")'))).toBe(true)
    })
})

describe("$distance", () => {
    test("returns the distance between two positions", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        game_state.vm_state.set_variable("origin", {type: "positions", value: [ISOLATED_POSITION]})
        game_state.vm_state.set_variable("neighbor", {type: "positions", value: [ADJACENT_TO_ISOLATED_POSITION]})

        expect(cast_number(evaluate_expression("$distance(origin, neighbor)"))).toBe(1)
    })
})

describe("$equipped", () => {
    test("is false until equipment is implemented", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner"}))

        expect(cast_boolean(evaluate_expression('$equipped(owner, "shield")'))).toBe(false)
    })
})

describe("$exists", () => {
    test("is true when the variable is bound", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner"}))

        expect(cast_boolean(evaluate_expression("$exists(owner)"))).toBe(true)
    })

    test("is false when the variable is not bound", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression("$exists(primary_target)"))).toBe(false)
    })
})

describe("$filter", () => {
    test("keeps positions that satisfy the condition", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        game_state.vm_state.set_variable("origin", {type: "positions", value: [ISOLATED_POSITION]})
        game_state.vm_state.set_variable("spots", {
            type: "positions",
            value: [ISOLATED_POSITION, ADJACENT_TO_ISOLATED_POSITION, DISTANT_POSITION],
        })

        expect(cast_positions(evaluate_expression(
            "$filter(spots, p, $equals($distance(p, origin), 1))",
        ))).toEqual([ADJACENT_TO_ISOLATED_POSITION])
    })
})

describe("$half_level", () => {
    test("returns half the creature's level rounded down", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner", level: 5}))

        expect(cast_number(evaluate_expression("$half_level(owner)"))).toBe(2)
    })
})

describe("$has_action_type_available", () => {
    test("is true when the creature has the action available", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        const owner = create_test_creature({name: "owner"})
        owner.available_actions.push("standard")
        bind_owner(owner)

        expect(cast_boolean(evaluate_expression('$has_action_type_available(owner, "standard")'))).toBe(true)
    })
})

describe("$has_combat_advantage", () => {
    test("is true when the attacker is flanking the defender", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const attacker = create_test_creature({name: "attacker", position: {x: 0, y: 1, footprint: 1}, team: 1})
        create_test_creature({name: "flank_partner", position: {x: 2, y: 1, footprint: 1}, team: 1})
        const defender = create_test_creature({name: "defender", position: {x: 1, y: 1, footprint: 1}, team: 2})

        expect(cast_boolean(evaluate_expression(
            `$has_combat_advantage($creature_by_id(${attacker.id}), $creature_by_id(${defender.id}))`,
        ))).toBe(true)
    })
})

describe("$has_valid_targeting", () => {
    test("is true when the power has a valid target", () => {
        const {evaluate_expression, create_test_creature, bind_owner, game_state} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner", position: ISOLATED_POSITION, team: 1}))
        create_test_creature({name: "enemy", position: ADJACENT_TO_ISOLATED_POSITION, team: 2})
        game_state.vm_state.set_variable(SYSTEM_KEYWORD.CURRENT_POWER, {type: "power", value: MELEE_POWER})

        expect(cast_boolean(evaluate_expression("$has_valid_targeting(current_power)"))).toBe(true)
    })
})

describe("$includes", () => {
    test("is true when the creature is in the list", () => {
        const {evaluate_expression, create_test_creature, game_state} = create_expression_test_context()
        const first = create_test_creature({name: "first"})
        const second = create_test_creature({name: "second"})
        game_state.vm_state.set_variable("party", {type: "creatures", value: [first, second]})

        expect(cast_boolean(evaluate_expression(
            `$includes(party, $creature_by_id(${second.id}))`,
        ))).toBe(true)
    })

    test("is false when the creature is not in the list", () => {
        const {evaluate_expression, create_test_creature, game_state} = create_expression_test_context()
        const listed = create_test_creature({name: "listed"})
        const outsider = create_test_creature({name: "outsider"})
        game_state.vm_state.set_variable("party", {type: "creatures", value: [listed]})

        expect(cast_boolean(evaluate_expression(
            `$includes(party, $creature_by_id(${outsider.id}))`,
        ))).toBe(false)
    })
})

describe("$is_bloodied", () => {
    test("is true when current hit points are at or below half of maximum", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner", hp_current: 5, hp_max: 10}))

        expect(cast_boolean(evaluate_expression("$is_bloodied(owner)"))).toBe(true)
    })

    test("is false when current hit points are above half of maximum", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner", hp_current: 6, hp_max: 10}))

        expect(cast_boolean(evaluate_expression("$is_bloodied(owner)"))).toBe(false)
    })
})

describe("$is_greater", () => {
    test("is true when the first number is greater", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression("$is_greater(3, 2)"))).toBe(true)
    })
})

describe("$is_greater_or_equal", () => {
    test("is true when the first number is greater or equal", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression("$is_greater_or_equal(2, 2)"))).toBe(true)
    })
})

describe("$is_lower", () => {
    test("is true when the first number is lower", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression("$is_lower(2, 3)"))).toBe(true)
    })
})

describe("$is_lower_or_equal", () => {
    test("is true when the first number is lower or equal", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression("$is_lower_or_equal(2, 2)"))).toBe(true)
    })
})

describe("$is_monster_template", () => {
    test("is true when the template matches", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner", template: "kobold_minion_01"}))

        expect(cast_boolean(evaluate_expression('$is_monster_template(owner, "kobold_minion_01")'))).toBe(true)
    })

    test("is false when the template does not match", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner", template: "kobold_minion_01"}))

        expect(cast_boolean(evaluate_expression('$is_monster_template(owner, "other")'))).toBe(false)
    })
})

describe("$let", () => {
    test("binds the value and evaluates the body", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_number(evaluate_expression("$let(2, x, $add(x, 3))"))).toBe(5)
    })
})

describe("$level", () => {
    test("returns the creature level", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner", level: 7}))

        expect(cast_number(evaluate_expression("$level(owner)"))).toBe(7)
    })
})

describe("$max", () => {
    test("returns the largest number in the list", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        bind_numbers(game_state, [
            {type: "number_resolved", value: 5, description: "five"},
            {type: "number_resolved", value: 9, description: "nine"},
            {type: "number_resolved", value: 2, description: "two"},
        ])

        expect(cast_number(evaluate_expression("$max(numbers)"))).toBe(9)
    })
})

describe("$not", () => {
    test("negates a boolean value", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression("$not($equals(1, 2))"))).toBe(true)
    })
})

describe("$not_equals", () => {
    test("is true when position lists differ", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        game_state.vm_state.set_variable("spot_a", {type: "positions", value: [ISOLATED_POSITION]})
        game_state.vm_state.set_variable("spot_b", {type: "positions", value: [DISTANT_POSITION]})

        expect(cast_boolean(evaluate_expression("$not_equals(spot_a, spot_b)"))).toBe(true)
    })

    test("is false when position lists are equal", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        game_state.vm_state.set_variable("spot", {type: "positions", value: [ISOLATED_POSITION]})

        expect(cast_boolean(evaluate_expression("$not_equals(spot, spot)"))).toBe(false)
    })
})

describe("$opportunity_attack_range", () => {
    test("returns one", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner"}))

        expect(cast_number(evaluate_expression("$opportunity_attack_range(owner)"))).toBe(1)
    })
})

describe("$or", () => {
    test("is true when any parameter is true", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression("$or($equals(1, 2), $equals(2, 2))"))).toBe(true)
    })

    test("is false when every parameter is false", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression("$or($equals(1, 2), $equals(3, 4))"))).toBe(false)
    })
})

describe("$position", () => {
    test("returns the creature position", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        const owner = create_test_creature({name: "owner", position: ISOLATED_POSITION})
        bind_owner(owner)

        expect(cast_positions(evaluate_expression("$position(owner)"))).toEqual([ISOLATED_POSITION])
    })
})

describe("$share_surface", () => {
    test("is true when the positions share a surface", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        game_state.vm_state.set_variable("spot", {type: "positions", value: [ISOLATED_POSITION]})

        expect(cast_boolean(evaluate_expression("$share_surface(spot, spot)"))).toBe(true)
    })

    test("is false when the positions do not share a surface", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        game_state.vm_state.set_variable("origin", {type: "positions", value: [ISOLATED_POSITION]})
        game_state.vm_state.set_variable("far", {type: "positions", value: [DISTANT_POSITION]})

        expect(cast_boolean(evaluate_expression("$share_surface(origin, far)"))).toBe(false)
    })
})

describe("$size", () => {
    test("returns the creature size value", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner", size: "large"}))

        expect(cast_number(evaluate_expression("$size(owner)"))).toBe(2)
    })
})

describe("$skill", () => {
    test("returns an explicit skill total when present", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner", skills: {athletics: 9}}))

        expect(cast_number(evaluate_expression('$skill(owner, "athletics")'))).toBe(9)
    })
})

describe("$speed", () => {
    test("returns the creature speed", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner", speed: 6}))

        expect(cast_number(evaluate_expression("$speed(owner)"))).toBe(6)
    })
})

describe("$targeting_type", () => {
    test("returns the power targeting category", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        game_state.vm_state.set_variable(SYSTEM_KEYWORD.CURRENT_POWER, {type: "power", value: MELEE_POWER})

        expect(cast_string(evaluate_expression("$targeting_type(current_power)"))).toBe("melee")
    })
})

describe("$template_name", () => {
    test("returns the creature template name or an empty string", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner", template: "evil_ritualist"}))

        expect(cast_string(evaluate_expression("$template_name(owner)"))).toBe("evil_ritualist")
    })
})

describe("$union", () => {
    test("merges creature lists without duplicates", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const first = create_test_creature({name: "first"})
        const second = create_test_creature({name: "second"})

        expect(cast_creatures(evaluate_expression(
            `$union($creature_by_id(${first.id}), $creature_by_id(${first.id}), $creature_by_id(${second.id}))`,
        ))).toEqual([first, second])
    })
})

describe("$add", () => {
    test("sums resolved number parameters", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_number(evaluate_expression("$add(2, 3, 4)"))).toBe(9)
    })

    test("throws when a parameter is not a number", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner"}))

        expect(() => evaluate_expression("$add(owner, 2)")).toThrow(/not all params evaluate to numbers/)
    })
})

describe("$adjacent_creatures", () => {
    test("returns adjacent creatures excluding the source", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        const owner = create_test_creature({name: "owner", position: ISOLATED_POSITION})
        const neighbor = create_test_creature({name: "neighbor", position: ADJACENT_TO_ISOLATED_POSITION})
        bind_owner(owner)

        expect(cast_creatures(evaluate_expression("$adjacent_creatures(owner)"))).toEqual([neighbor])
    })

    test("returns an empty list when there are no adjacent creatures", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner", position: ISOLATED_POSITION}))

        expect(cast_creatures(evaluate_expression("$adjacent_creatures(owner)"))).toEqual([])
    })

    test("throws when the parameter is not a creature", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(() => evaluate_expression("$adjacent_creatures(5)")).toThrow()
    })

    test("throws with the wrong parameter count", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const a = create_test_creature({name: "a"})
        const b = create_test_creature({name: "b"})

        expect(() => evaluate_expression(
            `$adjacent_creatures($creature_by_id(${a.id}), $creature_by_id(${b.id}))`,
        )).toThrow(/expected '1' parameters/)
    })
})

describe("$are_enemies", () => {
    test("is false for allies", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const a = create_test_creature({name: "a", position: IRRELEVANT_POSITIONS[0], team: 1})
        const b = create_test_creature({name: "b", position: IRRELEVANT_POSITIONS[1], team: 1})

        expect(cast_boolean(evaluate_expression(
            `$are_enemies($creature_by_id(${a.id}), $creature_by_id(${b.id}))`,
        ))).toBe(false)
    })

    test("is true for enemies", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const a = create_test_creature({name: "a", position: IRRELEVANT_POSITIONS[0], team: 1})
        const b = create_test_creature({name: "b", position: IRRELEVANT_POSITIONS[1], team: 2})

        expect(cast_boolean(evaluate_expression(
            `$are_enemies($creature_by_id(${a.id}), $creature_by_id(${b.id}))`,
        ))).toBe(true)
    })

    test("is true when either creature has no team", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const a = create_test_creature({name: "a", position: IRRELEVANT_POSITIONS[0], team: 1})
        const b = create_test_creature({name: "b", position: IRRELEVANT_POSITIONS[1], team: null})

        expect(cast_boolean(evaluate_expression(
            `$are_enemies($creature_by_id(${a.id}), $creature_by_id(${b.id}))`,
        ))).toBe(true)
    })

    test("throws with the wrong parameter count", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(() => evaluate_expression("$are_enemies(owner)")).toThrow(/expected '2' parameters/)
    })
})

describe("$count", () => {
    test("returns zero for an empty creature list", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        game_state.vm_state.set_variable("targets", {type: "creatures", value: []})

        expect(cast_number(evaluate_expression("$count(targets)"))).toBe(0)
    })

    test("returns the length of a creature list", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const creature = create_test_creature({name: "creature"})

        expect(cast_number(evaluate_expression(`$count($creature_by_id(${creature.id}))`))).toBe(1)
    })

    test("returns the length of a numbers list", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        bind_numbers(game_state, [
            {type: "number_resolved", value: 1, description: "one"},
            {type: "number_resolved", value: 2, description: "two"},
        ])

        expect(cast_number(evaluate_expression("$count(numbers)"))).toBe(2)
    })

    test("throws when the parameter is not a creature list", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(() => evaluate_expression("$count(5)")).toThrow()
    })

    test("throws with the wrong parameter count", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(() => evaluate_expression("$count(5, 6)")).toThrow(/expected '1' parameters/)
    })
})

describe("$creature_by_id", () => {
    test("returns the creature with the given id", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const creature = create_test_creature({name: "creature"})

        expect(cast_creature(evaluate_expression(`$creature_by_id(${creature.id})`))).toBe(creature)
    })

    test("throws for an invalid creature id", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(() => evaluate_expression("$creature_by_id(99)")).toThrow(/out of bounds/)
    })

    test("throws with the wrong parameter count", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const creature = create_test_creature({name: "creature"})

        expect(() => evaluate_expression(`$creature_by_id(${creature.id}, 2)`)).toThrow(/expected '1' parameters/)
    })
})

describe("$equals", () => {
    test("is true when both parameters are the same string", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression('$equals("melee", "melee")'))).toBe(true)
    })

    test("is true when both parameters are the same resolved number", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression("$equals(3, 3)"))).toBe(true)
    })

    test("is false when parameters are different strings", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression('$equals("melee", "ranged")'))).toBe(false)
    })

    test("is false when parameters are different resolved numbers", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression("$equals(3, 5)"))).toBe(false)
    })

    test("is true when both parameters refer to the same creature", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const a = create_test_creature({name: "a", position: IRRELEVANT_POSITIONS[0], team: 1})

        expect(cast_boolean(evaluate_expression(
            `$equals($creature_by_id(${a.id}), $creature_by_id(${a.id}))`,
        ))).toBe(true)
    })

    test("is false when parameters refer to different creatures", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const a = create_test_creature({name: "a", position: IRRELEVANT_POSITIONS[0], team: 1})
        const b = create_test_creature({name: "b", position: IRRELEVANT_POSITIONS[1], team: 1})

        expect(cast_boolean(evaluate_expression(
            `$equals($creature_by_id(${a.id}), $creature_by_id(${b.id}))`,
        ))).toBe(false)
    })

    test("throws when parameter types do not match", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(() => evaluate_expression('$equals("melee", 3)')).toThrow(/Expected type/)
    })

    test("throws with the wrong parameter count", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(() => evaluate_expression("$equals(owner)")).toThrow(/expected '2' parameters/)
    })
})

describe("$filter_creatures", () => {
    test("keeps creatures that satisfy the condition", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        const owner = create_test_creature({name: "owner", position: ISOLATED_POSITION, team: 1})
        const ally = create_test_creature({name: "ally", position: ADJACENT_TO_ISOLATED_POSITION, team: 1})
        bind_owner(owner)

        expect(cast_creatures(evaluate_expression(
            `$filter_creatures($adjacent_creatures(owner), $is_ally(owner, filter_creature))`,
        ))).toEqual([ally])
    })

    test("returns an empty list when no creatures satisfy the condition", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        const owner = create_test_creature({name: "owner", position: ISOLATED_POSITION, team: 2})
        create_test_creature({name: "neighbor", position: ADJACENT_TO_ISOLATED_POSITION, team: 1})
        bind_owner(owner)

        expect(cast_creatures(evaluate_expression(
            `$filter_creatures($adjacent_creatures(owner), $is_ally(owner, filter_creature))`,
        ))).toEqual([])
    })

    test("throws when the creature list parameter is not a creature list", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(() => evaluate_expression("$filter_creatures(5, $add(1, 1))")).toThrow()
    })

    test("throws with the wrong parameter count", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner"}))

        expect(() => evaluate_expression("$filter_creatures($adjacent_creatures(owner))")).toThrow(/expected '2' parameters/)
    })
})

describe("$get_by_index", () => {
    test("returns the creature at the given index", () => {
        const {evaluate_expression, create_test_creature, game_state} = create_expression_test_context()
        const first = create_test_creature({name: "first"})
        const second = create_test_creature({name: "second"})
        game_state.vm_state.set_variable("defenders", {type: "creatures", value: [first, second]})

        expect(cast_creature(evaluate_expression("$get_by_index(defenders, 1)"))).toBe(second)
    })

    test("returns the number at the given index", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        game_state.vm_state.set_variable("hit_status_values", {
            type: "numbers",
            value: [to_hit_status_number(HIT_STATUS.MISS), to_hit_status_number(HIT_STATUS.HIT)],
        })

        expect(cast_number(evaluate_expression("$get_by_index(hit_status_values, 1)"))).toBe(HIT_STATUS.HIT)
    })

    test("returns the position at the given index", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        const first = ISOLATED_POSITION
        const second = ADJACENT_TO_ISOLATED_POSITION
        game_state.vm_state.set_variable("spots", {type: "positions", value: [first, second]})

        expect(evaluate_expression("$get_by_index(spots, 1)")).toEqual({type: "positions", value: [second]})
    })

    test("throws when the index is out of bounds", () => {
        const {evaluate_expression, create_test_creature, game_state} = create_expression_test_context()
        const creature = create_test_creature({name: "only"})
        game_state.vm_state.set_variable("defenders", {type: "creatures", value: [creature]})

        expect(() => evaluate_expression("$get_by_index(defenders, 1)")).toThrow(/out of bounds/)
    })

    test("throws when the collection is not a supported type", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(() => evaluate_expression("$get_by_index(5, 0)")).toThrow()
    })

    test("throws with the wrong parameter count", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(() => evaluate_expression("$get_by_index(5)")).toThrow(/expected '2' parameters/)
    })
})

describe("$is_ally", () => {
    test("is true when both creatures share a non-null team", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const a = create_test_creature({name: "a", position: IRRELEVANT_POSITIONS[0], team: 1})
        const b = create_test_creature({name: "b", position: IRRELEVANT_POSITIONS[1], team: 1})

        expect(cast_boolean(evaluate_expression(
            `$is_ally($creature_by_id(${a.id}), $creature_by_id(${b.id}))`,
        ))).toBe(true)
    })

    test("is false when creatures are on different teams", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const a = create_test_creature({name: "a", position: IRRELEVANT_POSITIONS[0], team: 1})
        const b = create_test_creature({name: "b", position: IRRELEVANT_POSITIONS[1], team: 2})

        expect(cast_boolean(evaluate_expression(
            `$is_ally($creature_by_id(${a.id}), $creature_by_id(${b.id}))`,
        ))).toBe(false)
    })

    test("is false when both creatures are the same", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const a = create_test_creature({name: "a", position: IRRELEVANT_POSITIONS[0], team: 1})

        expect(cast_boolean(evaluate_expression(
            `$is_ally($creature_by_id(${a.id}), $creature_by_id(${a.id}))`,
        ))).toBe(false)
    })

    test("is false when either creature has no team", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const a = create_test_creature({name: "a", position: IRRELEVANT_POSITIONS[0], team: 1})
        const b = create_test_creature({name: "b", position: IRRELEVANT_POSITIONS[1], team: null})

        expect(cast_boolean(evaluate_expression(
            `$is_ally($creature_by_id(${a.id}), $creature_by_id(${b.id}))`,
        ))).toBe(false)
    })

    test("throws with the wrong parameter count", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(() => evaluate_expression("$is_ally(owner)")).toThrow(/expected '2' parameters/)
    })
})

describe("$is_race", () => {
    test("is true when the creature race matches", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const kobold = create_test_creature({name: "kobold", race: "kobold"})

        expect(cast_boolean(evaluate_expression(
            `$is_race($creature_by_id(${kobold.id}), "kobold")`,
        ))).toBe(true)
    })

    test("is false when the race does not match", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const kobold = create_test_creature({name: "kobold", race: "kobold"})

        expect(cast_boolean(evaluate_expression(
            `$is_race($creature_by_id(${kobold.id}), "human")`,
        ))).toBe(false)
    })

    test("is false when the creature has no race", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const unknown = create_test_creature({name: "unknown", race: null})

        expect(cast_boolean(evaluate_expression(
            `$is_race($creature_by_id(${unknown.id}), "kobold")`,
        ))).toBe(false)
    })

    test("throws when the race parameter is not a string", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const creature = create_test_creature({name: "creature"})

        expect(() => evaluate_expression(
            `$is_race($creature_by_id(${creature.id}), $creature_by_id(${creature.id}))`,
        )).toThrow()
    })

    test("throws with the wrong parameter count", () => {
        const {evaluate_expression, create_test_creature} = create_expression_test_context()
        const creature = create_test_creature({name: "creature"})

        expect(() => evaluate_expression(`$is_race($creature_by_id(${creature.id}))`)).toThrow(/expected '2' parameters/)
    })
})

describe("$map", () => {
    test("evaluates the expression for each creature in the list", () => {
        const {evaluate_expression, create_test_creature, bind_creature, game_state} = create_expression_test_context()
        const attacker = create_test_creature({name: "attacker", position: ISOLATED_POSITION})
        const near = create_test_creature({name: "near", position: ADJACENT_TO_ISOLATED_POSITION})
        const far = create_test_creature({name: "far", position: DISTANT_POSITION})

        bind_creature(SYSTEM_KEYWORD.TRIGGER_ACTIVATOR, attacker)
        game_state.vm_state.set_variable(SYSTEM_KEYWORD.TARGETS, {type: "creatures", value: [near, far]})

        expect(get_number_values(
            "$map(targets, x, $distance(x, trigger_activator))",
            evaluate_expression,
        )).toEqual([1, 3])
    })

    test("returns an empty list for an empty creature list", () => {
        const {evaluate_expression, create_test_creature, bind_creature, game_state} = create_expression_test_context()
        bind_creature(SYSTEM_KEYWORD.TRIGGER_ACTIVATOR, create_test_creature({name: "attacker"}))
        game_state.vm_state.set_variable(SYSTEM_KEYWORD.TARGETS, {type: "creatures", value: []})

        expect(get_number_values(
            "$map(targets, x, $distance(x, trigger_activator))",
            evaluate_expression,
        )).toEqual([])
    })

    test("evaluates the expression for each number in the list", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        bind_numbers(game_state, [
            {type: "number_resolved", value: 2, description: "two"},
            {type: "number_resolved", value: 5, description: "five"},
        ])

        expect(get_number_values("$map(numbers, x, $add(x, 1))", evaluate_expression)).toEqual([3, 6])
    })

    test("throws when the creature list parameter is not a creature list", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(() => evaluate_expression("$map(5, x, $add(1, 1))")).toThrow()
    })

    test("throws when the variable name is not a keyword or string", () => {
        const {evaluate_expression, create_test_creature, bind_creature, game_state} = create_expression_test_context()
        bind_creature(SYSTEM_KEYWORD.TRIGGER_ACTIVATOR, create_test_creature({name: "attacker"}))
        game_state.vm_state.set_variable(SYSTEM_KEYWORD.TARGETS, {type: "creatures", value: []})

        expect(() => evaluate_expression("$map(targets, 5, $add(1, 1))")).toThrow(/Expected type 'keyword', got 'number'/)
    })

    test("throws when the mapped expression does not evaluate to a number", () => {
        const {evaluate_expression, create_test_creature, bind_creature, game_state} = create_expression_test_context()
        const attacker = create_test_creature({name: "attacker", team: 1})
        const enemy = create_test_creature({name: "enemy", team: 2})

        bind_creature(SYSTEM_KEYWORD.TRIGGER_ACTIVATOR, attacker)
        game_state.vm_state.set_variable(SYSTEM_KEYWORD.TARGETS, {type: "creatures", value: [enemy]})

        expect(() => evaluate_expression("$map(targets, x, $is_ally(x, trigger_activator))")).toThrow()
    })

    test("throws with the wrong parameter count", () => {
        const {evaluate_expression, create_test_creature, bind_creature, game_state} = create_expression_test_context()
        bind_creature(SYSTEM_KEYWORD.TRIGGER_ACTIVATOR, create_test_creature({name: "attacker"}))
        game_state.vm_state.set_variable(SYSTEM_KEYWORD.TARGETS, {type: "creatures", value: []})

        expect(() => evaluate_expression("$map(targets, x)")).toThrow(/expected '3' parameters/)
    })
})

describe("$min", () => {
    test("returns the smallest number in the list", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        bind_numbers(game_state, [
            {type: "number_resolved", value: 5, description: "five"},
            {type: "number_resolved", value: 2, description: "two"},
            {type: "number_resolved", value: 8, description: "eight"},
        ])

        expect(cast_number(evaluate_expression("$min(numbers)"))).toBe(2)
    })

    test("returns a single resolved number parameter", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_number(evaluate_expression("$min(5)"))).toBe(5)
    })

    test("returns the minimum across multiple parameters", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        bind_numbers(game_state, [
            {type: "number_resolved", value: 5, description: "five"},
            {type: "number_resolved", value: 2, description: "two"},
        ])

        expect(cast_number(evaluate_expression("$min(numbers, 8)"))).toBe(2)
    })

    test("throws when the number list is empty", () => {
        const {evaluate_expression, game_state} = create_expression_test_context()
        bind_numbers(game_state, [])

        expect(() => evaluate_expression("$min(numbers)")).toThrow(/Expected array to not be empty/)
    })

    test("throws when a parameter is not a number", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner"}))

        expect(() => evaluate_expression("$min(owner)")).toThrow(/Could not cast expression/)
    })
})

describe("$multiply", () => {
    test("multiplies resolved number parameters", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_number(evaluate_expression("$multiply(2, 3, 4)"))).toBe(24)
    })

    test("throws when a parameter is not a number", () => {
        const {evaluate_expression, create_test_creature, bind_owner} = create_expression_test_context()
        bind_owner(create_test_creature({name: "owner"}))

        expect(() => evaluate_expression("$multiply(owner, 2)")).toThrow(/not all params evaluate to numbers/)
    })
})