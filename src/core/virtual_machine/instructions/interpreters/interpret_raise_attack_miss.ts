import {cast_creature} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionRaiseAttackMiss} from "core/virtual_machine/instructions/instructions";

export const interpret_raise_attack_miss = ({
                                                game_state,
                                                game_events,
                                                instruction,
                                            }: InterpretInstructionProps<InstructionRaiseAttackMiss>) => {
    const defender = cast_creature(game_state.vm_state.get_variable(instruction.defender_label))
    game_events.on_creature_missed.raise(defender)
}