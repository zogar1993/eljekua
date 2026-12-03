import {cast_boolean} from "core/game_state/GameQueries";
import {create_expression_test_context, IRRELEVANT_POSITIONS} from "tests/utils/create_expression_test_context";

describe("$equals", () => {
    test("is true when both parameters are the same string", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression('$equals("melee", "melee")'))).toBe(true)
    })

    test("is false when parameters are different strings", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression('$equals("melee", "ranged")'))).toBe(false)
    })

    test("is true when both parameters are the same resolved number", () => {
        const {evaluate_expression} = create_expression_test_context()

        expect(cast_boolean(evaluate_expression("$equals(3, 3)"))).toBe(true)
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