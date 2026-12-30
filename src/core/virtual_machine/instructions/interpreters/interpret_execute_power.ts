import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionExecutePower} from "core/virtual_machine/instructions/instructions";
import type {Expr} from "core/virtual_machine/expressions/types";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {GameState} from "core/game_state/GameState";
import {VMState} from "core/virtual_machine/VMState";
import {resolve_power} from "core/virtual_machine/resolve_power";
import {Power} from "core/virtual_machine/Power";
import {cast_power_id} from "core/game_state/GameQueries";

export const interpret_execute_power = ({
                                            instruction,
                                            game_state,
                                        }: InterpretInstructionProps<InstructionExecutePower>) => {
    const {vm_state} = game_state
    const power = resolve_power_for_execute_instruction({instruction, game_state, vm_state})

    const initialization = instruction.initialization ?? []
    const variables: Record<string, Expr> = {}

    for (const {from_label, to_label} of initialization)
        variables[to_label] = vm_state.get_variable(from_label)

    if (!initialization.some(({to_label}) => to_label === SYSTEM_KEYWORD.OWNER)) {
        const owner = vm_state.get_acting_creature()
        variables[SYSTEM_KEYWORD.OWNER] = {type: "creatures", value: [owner]}
    }

    variables[SYSTEM_KEYWORD.CURRENT_POWER] = {type: "power_id", value: power.id}

    vm_state.add_scoped_instruction_frame({instructions: power.instructions, variables})
}

//TODO P0 this is probably wrong too
const resolve_power_for_execute_instruction = ({
                                                          instruction,
                                                          game_state,
                                                          vm_state,
                                                      }: {
    instruction: InstructionExecutePower
    game_state: GameState
    vm_state: VMState
}): Power => {
    if (instruction.power_id !== null)
        return resolve_power({game_state, power_id: instruction.power_id})

    const variable_label = instruction.power_variable_label
    if (variable_label === null)
        throw new Error("execute_power requires power_id or power_variable_label")

    return resolve_power({
        game_state,
        power_id: cast_power_id(vm_state.get_variable(variable_label)),
    })
}