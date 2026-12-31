import {cast_creature} from "core/game_state/GameQueries";
import {expend_creature_action} from "core/battlegrid/creatures/Creature";
import {ACTION_TYPES_WITHOUT_ACTION_POOL} from "core/battlegrid/creatures/ActionType";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionExecutePower} from "core/virtual_machine/instructions/instructions";
import type {Expr} from "core/virtual_machine/expressions/types";
import {AST, SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {power_registry} from "core/compiler/power_registry";

export const interpret_execute_power = ({
                                            instruction,
                                            game_state,
                                            game_queries,
                                            game_events,
                                        }: InterpretInstructionProps<InstructionExecutePower>) => {
    const {vm_state} = game_state
    const power = power_registry.get(instruction.power_id)

    //TODO this seems odd as it uses both action expenditure and action type
    if (!instruction.skip_action_expenditure && !ACTION_TYPES_WITHOUT_ACTION_POOL.includes(power.type.action)) {
        const owner = cast_creature(game_queries.evaluate(AST.OWNER))
        expend_creature_action({creature: owner, action: power.type.action})
        game_events.on_creature_available_actions_changed.raise(owner)
    }

    const initialization = instruction.initialization ?? []
    const variables: Record<string, Expr> = {}

    for (const {from_label, to_label} of initialization)
        variables[to_label] = vm_state.get_variable(from_label)

    //TODO check this just in case
    for (const label of [SYSTEM_KEYWORD.TRIGGER_ACTIVATOR, SYSTEM_KEYWORD.TRIGGER_OWNER]) {
        if (vm_state.has_variable(label))
            variables[label] = vm_state.get_variable(label)
    }

    if (!initialization.some(({to_label}) => to_label === SYSTEM_KEYWORD.OWNER)) {
        const owner = vm_state.get_acting_creature()
        variables[SYSTEM_KEYWORD.OWNER] = {type: "creatures", value: [owner]}
    }

    variables[SYSTEM_KEYWORD.CURRENT_POWER] = {type: "power_id", value: power.id}

    vm_state.add_scoped_instruction_frame({instructions: power.instructions, variables})
}