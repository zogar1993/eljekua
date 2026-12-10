import {run_start_of_turn_hooks} from "core/turns/run_start_of_turn_hooks";
import type {InstructionLoop} from "core/instruction_loop";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import type {GameEvents} from "core/events/GameEvents";
import type {GameState} from "core/game_state/GameState";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";


export const create_start_battle = (
    {game_state, instruction_loop, game_events}: {
        game_state: GameState
        instruction_loop: InstructionLoop
        game_events: GameEvents
    }
) => () => {
    const {initiative_order, vm_state} = game_state

    initiative_order.start()

    run_start_of_turn_hooks({game_state, game_events})
    const frame = {instructions: [ADD_CURRENT_TURN_BASE_OPTIONS, JUMP_TO_START], variables: BASE_FRAME_VARIABLES};
    vm_state.add_scoped_instruction_frame(frame)
    instruction_loop.run()
}

const ADD_CURRENT_TURN_BASE_OPTIONS = {
    type: INSTRUCTION_TYPE.ADD_CURRENT_TURN_BASE_OPTIONS
} as const

const JUMP_TO_START = {
    type: INSTRUCTION_TYPE.JUMP,
    offset: -1
} as const

const BASE_FRAME_VARIABLES = {[SYSTEM_KEYWORD.BASE_FRAME]: {type: "boolean", value: true}} as const