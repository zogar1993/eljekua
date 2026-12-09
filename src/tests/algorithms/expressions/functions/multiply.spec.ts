import {cast_number} from "core/game_state/GameQueries";
import {create_expression_test_context} from "tests/utils/create_expression_test_context";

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