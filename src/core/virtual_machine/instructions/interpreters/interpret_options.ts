import {cast_boolean} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import {INTERACTION_TYPE} from "core/interactions/Interactions";
import type {InstructionOptions} from "core/virtual_machine/instructions/instructions";

export const interpret_options = ({
                                      instruction,
                                      game_queries,
                                      game_state
                                  }: InterpretInstructionProps<InstructionOptions>) => {
    const {vm_state, available_interaction} = game_state
    available_interaction.set_available_interactions({
        type: INTERACTION_TYPE.OPTION_SELECT,
        available_options: instruction.options.map(({text, condition, instructions}) => ({
                text,
                on_click: () => vm_state.add_child_instruction_frame({instructions}),
                disabled: condition ? !cast_boolean(game_queries.evaluate(condition)) : false
            })
        )
    })
}