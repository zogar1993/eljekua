import {cast_creature, cast_power_id} from "core/game_state/GameQueries";
import {resolve_power} from "core/virtual_machine/resolve_power";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import type {AttackLogEntry} from "tests/utils/creature_test_helpers";
import {create_creature_test_helpers} from "tests/utils/creature_test_helpers";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";
import {create_test_game} from "tests/utils/create_test_game";

const test_game = create_test_game({attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS})
const {vm_state, game_events, game_state} = test_game

const attack_log: Array<AttackLogEntry> = []

game_events.on_creature_missed.add_handler((creature) => {
    const attacker = cast_creature(vm_state.get_variable(SYSTEM_KEYWORD.OWNER))
    const power_name = resolve_power({
        game_state,
        power_id: cast_power_id(vm_state.get_variable(SYSTEM_KEYWORD.CURRENT_POWER)),
    }).name
    attack_log.push({attacker: attacker.data.name, target: creature.data.name, power_name})
})

const {given_a_creature_is_created, given_creature, when_creature, then_creature} = create_creature_test_helpers({
    ...test_game,
    attack_log,
})

const start_battle = test_game.start_battle

describe("when an enemy leaves a space adjacent to a creature", () => {
    test(`the creature can perform an opportunity attack to it`, () => {
        // Both ragoz and calendula are next to linuar.
        // When ragoz moves, the opportunity attack should target him automatically.
        // The reason for calendula being here is so we have multiple basic attack valid targets
        given_a_creature_is_created({name: "linuar", team: 1, position: {x: 0, y: 0, footprint: 1}})
        given_a_creature_is_created({name: "ragoz", team: 2, position: {x: 1, y: 0, footprint: 1}})
        given_a_creature_is_created({name: "calendula", team: 2, position: {x: 1, y: 1, footprint: 1}})
        start_battle()
        given_creature("ragoz").is_in_its_turn()

        when_creature("ragoz").moves_through({x: 2, y: 0})

        then_creature("ragoz").is_at_position({x: 1, y: 0}) //hasn't moved yet

        when_creature("linuar").selects_action("Opportunity Attack")
        when_creature("linuar").selects_action("Melee Basic Attack")
        when_creature("linuar").misses_attack_roll_against("ragoz")

        then_creature("linuar").has_performed_action("Melee Basic Attack", {target: "ragoz"})

        then_creature("ragoz").is_at_position({x: 2, y: 0})
    })
})
