import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionSaveVariable} from "core/virtual_machine/instructions/instructions";

export const interpret_save_variable = ({
                                            instruction,
                                            game_state,
                                            game_queries
                                        }: InterpretInstructionProps<InstructionSaveVariable>) => {
    const {vm_state} = game_state
//TODO P0 the distinctio between power and other variables is odd
    if ("power_id" in instruction)
        vm_state.set_variable(instruction.label, {type: "power_id", value: instruction.power_id})
    else
        vm_state.set_variable(instruction.label, game_queries.evaluate(instruction.value))
}