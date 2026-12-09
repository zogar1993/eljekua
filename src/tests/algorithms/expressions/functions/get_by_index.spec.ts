import {cast_creature, cast_number} from "core/game_state/GameQueries";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {to_hit_status_number} from "core/virtual_machine/expressions/hit_status_utils";
import {create_expression_test_context} from "tests/utils/create_expression_test_context";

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