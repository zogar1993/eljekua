import {cast_string} from "core/game_state/GameQueries";
import {create_expression_test_context} from "tests/utils/create_expression_test_context";

describe("string literal", () => {
    test("evaluates to a string", () => {
        const {evaluate_expression, game_queries} = create_expression_test_context()

        expect(cast_string(evaluate_expression(`"kobold"`))).toBe("kobold")
    })
})
