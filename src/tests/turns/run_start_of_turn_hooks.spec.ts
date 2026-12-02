import {add_creature_status, type Creature, type Status} from "core/battlegrid/creatures/Creature";
import {run_end_of_turn_hooks} from "core/turns/run_end_of_turn_hooks";
import {run_start_of_turn_hooks} from "core/turns/run_start_of_turn_hooks";
import {create_creature_test_helpers} from "tests/utils/creature_test_helpers";
import {create_test_game} from "tests/utils/create_test_game";

const POSITION = {x: 0, y: 0, footprint: 1} as const

const status_until_end_of_your_next_turn = (caster: Creature): Status => ({
    rule: {type: "grant_combat_advantage", conditions: [], variables: {}},
    durations: [{until: "next_turn_end", creature: caster}],
})

describe("run_start_of_turn_hooks", () => {
    let test_game: ReturnType<typeof create_test_game>
    let given_a_creature_is_created: ReturnType<typeof create_creature_test_helpers>["given_a_creature_is_created"]

    beforeEach(() => {
        test_game = create_test_game()
        const helpers = create_creature_test_helpers({...test_game})
        given_a_creature_is_created = helpers.given_a_creature_is_created
    })

    test("transitions next_turn_end to turn_end on another creature when the referenced creature's turn starts", () => {
        given_a_creature_is_created({name: "caster", team: 1, position: POSITION})
        given_a_creature_is_created({name: "target", team: 2, position: {x: 1, y: 0, footprint: 1}})

        const caster = test_game.creatures.get_all().find(c => c.data.name === "caster")!
        const target = test_game.creatures.get_all().find(c => c.data.name === "target")!

        add_creature_status({creature: target, status: status_until_end_of_your_next_turn(caster)})

        test_game.initiative_order.start()
        test_game.initiative_order.set_current_turn(caster)
        run_start_of_turn_hooks({game_state: test_game.game_state, game_events: test_game.game_events})

        const [status] = [...target.statuses]
        expect(status.durations[0].until).toBe("turn_end")
    })

    test("removes until_end_of_your_next_turn status from another creature at end of the referenced creature's turn", () => {
        given_a_creature_is_created({name: "caster", team: 1, position: POSITION})
        given_a_creature_is_created({name: "target", team: 2, position: {x: 1, y: 0, footprint: 1}})

        const caster = test_game.creatures.get_all().find(c => c.data.name === "caster")!
        const target = test_game.creatures.get_all().find(c => c.data.name === "target")!

        add_creature_status({creature: target, status: status_until_end_of_your_next_turn(caster)})

        test_game.initiative_order.start()
        test_game.initiative_order.set_current_turn(caster)
        run_start_of_turn_hooks({game_state: test_game.game_state, game_events: test_game.game_events})
        run_end_of_turn_hooks({game_state: test_game.game_state})

        expect(target.statuses.has("grant_combat_advantage")).toBe(false)
    })

    test("keeps next_turn_end unchanged when a different creature's turn starts", () => {
        given_a_creature_is_created({name: "caster", team: 1, position: POSITION})
        given_a_creature_is_created({name: "target", team: 2, position: {x: 1, y: 0, footprint: 1}})

        const caster = test_game.creatures.get_all().find(c => c.data.name === "caster")!
        const target = test_game.creatures.get_all().find(c => c.data.name === "target")!

        add_creature_status({creature: target, status: status_until_end_of_your_next_turn(caster)})

        test_game.initiative_order.start()
        test_game.initiative_order.set_current_turn(target)
        run_start_of_turn_hooks({game_state: test_game.game_state, game_events: test_game.game_events})

        const [status] = [...target.statuses]
        expect(status.durations[0].until).toBe("next_turn_end")
    })
})