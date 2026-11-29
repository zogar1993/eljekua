import {cast_creatures} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import {INTERACTION_TYPE} from "core/interactions/Interactions";
import type {InstructionSelectAttackD20Roll} from "core/virtual_machine/instructions/instructions";

export const interpret_select_attack_d20_roll = ({
                                                     game_state,
                                                     instruction,
                                                     game_queries,
                                                 }: InterpretInstructionProps<InstructionSelectAttackD20Roll>) => {
    const {vm_state, available_interaction} = game_state
    const defenders = cast_creatures(vm_state.get_variable(instruction.defender_label))

    available_interaction.set_available_interactions({
        type: INTERACTION_TYPE.D20_ROLL_SELECT,
        creature_ids: defenders.map(defender => defender.id),
    })
}
