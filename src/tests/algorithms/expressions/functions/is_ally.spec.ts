import {cast_boolean} from "core/game_state/GameQueries";
import {create_expression_test_context, IRRELEVANT_POSITIONS} from "tests/utils/create_expression_test_context";

describe("$is_ally", () => {
    test("is true when both creatures share a non-null team", () => {
        const {evaluate_expression, create_test_creature, game_queries} = create_expression_test_context()
        const a = create_test_creature({name: "a", position: IRRELEVANT_POSITIONS[0], team: 1})
        const b = create_test_creature({name: "b", position: IRRELEVANT_POSITIONS[1], team: 1})

        expect(cast_boolean(evaluate_expression(
            `$is_ally($creature_by_id(${a.id}), $creature_by_id(${b.id}))`,
        ))).toBe(true)
    })

    test("is false when creatures are on different teams", () => {
        const {evaluate_expression, create_test_creature, game_queries} = create_expression_test_context()
        const a = create_test_creature({name: "a", position: IRRELEVANT_POSITIONS[0], team: 1})
        const b = create_test_creature({name: "b", position: IRRELEVANT_POSITIONS[1], team: 2})

        expect(cast_boolean(evaluate_expression(
            `$is_ally($creature_by_id(${a.id}), $creature_by_id(${b.id}))`,
        ))).toBe(false)
    })

    test("is false when both creatures are the same", () => {
        const {evaluate_expression, create_test_creature, game_queries} = create_expression_test_context()
        const a = create_test_creature({name: "a", position: IRRELEVANT_POSITIONS[0], team: 1})

        expect(cast_boolean(evaluate_expression(
            `$is_ally($creature_by_id(${a.id}), $creature_by_id(${a.id}))`,
        ))).toBe(false)
    })

    test("is false when either creature has no team", () => {
        const {evaluate_expression, create_test_creature, game_queries} = create_expression_test_context()
        const a = create_test_creature({name: "a", position: IRRELEVANT_POSITIONS[0], team: 1})
        const b = create_test_creature({name: "b", position: IRRELEVANT_POSITIONS[1], team: null})

        expect(cast_boolean(evaluate_expression(
            `$is_ally($creature_by_id(${a.id}), $creature_by_id(${b.id}))`,
        ))).toBe(false)
    })

    test("throws with the wrong parameter count", () => {
        const {evaluate_expression, game_queries} = create_expression_test_context()

        expect(() => evaluate_expression("$is_ally(owner)")).toThrow(/expected '2' parameters/)
    })
})
