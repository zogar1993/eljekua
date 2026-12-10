import type {Creature} from "core/battlegrid/creatures/Creature";
import {run_end_of_turn_hooks} from "core/turns/run_end_of_turn_hooks";
import {run_start_of_turn_hooks} from "core/turns/run_start_of_turn_hooks";
import type {GameEvents} from "core/events/GameEvents";
import type {GameState} from "core/game_state/GameState";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";


export const create_set_current_turn_to_creature = ({game_state, game_events}: {
    game_state: GameState
    game_events: GameEvents
}) => ({creature}: { creature: Creature }) => {
    const {vm_state, initiative_order} = game_state

    run_end_of_turn_hooks({game_state})

    while (!vm_state.has_variable(SYSTEM_KEYWORD.BASE_FRAME))
        vm_state.pop_instruction_frame()

    initiative_order.set_current_turn(creature)

    run_start_of_turn_hooks({game_state, game_events})
}