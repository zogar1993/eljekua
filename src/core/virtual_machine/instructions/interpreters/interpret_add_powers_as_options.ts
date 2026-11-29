import {cast_creature} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {
    Instruction,
    InstructionAddPowers,
    InstructionOptionsItem
} from "core/virtual_machine/instructions/instructions";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import type {AstNode} from "core/expressions/parser/nodes/AstNode";
import {TURN_ACTION_TYPES} from "core/battlegrid/creatures/ActionType";
import type {Power} from "core/expressions/parser/transform_power_ir_into_vm_representation";
import {remove_from_array_by_index} from "stdlib/remove_from_array_by_index";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {FUNCTION_NAME} from "core/expressions/function_names";
import {assert_unreachable} from "stdlib/assert";

export const interpret_add_powers_as_options = ({
                                                    instruction,
                                                    game_state,
                                                    game_queries
                                                }: InterpretInstructionProps<InstructionAddPowers>) => {
    const {vm_state} = game_state
    const creature = cast_creature(game_queries.evaluate(instruction.creature))
    const filtered_powers = filter_powers({powers: creature.data.powers, filter: instruction.filter})

    const options: Array<InstructionOptionsItem> = []

    for (const power of filtered_powers) {
        const power_label = `power_${power.name.replaceAll(" ", "_").toLowerCase()}`
        const is_opportunity_attack = instruction.cost === "opportunity"
        const action_type_cost = instruction.cost === "normal" ? power.type.action : instruction.cost
        const initialization = is_opportunity_attack ? [{
            from_label: SYSTEM_KEYWORD.TRIGGER_ACTIVATOR,
            to_label: SYSTEM_KEYWORD.PRIMARY_TARGET
        }] : []
        const instructions: Array<Instruction> = [
            {type: INSTRUCTION_TYPE.EXPEND_ACTION, action_type: action_type_cost},
            {type: INSTRUCTION_TYPE.EXECUTE_POWER, power_label, initialization}
        ]
        const condition: AstNode = {
            type: "function",
            name: "and",
            parameters: [
                {
                    type: "function",
                    name: FUNCTION_NAME.HAS_VALID_TARGETING,
                    parameters: [{type: "keyword", value: power_label}]
                },
                {
                    type: "function",
                    name: FUNCTION_NAME.CAN_EXPEND_ACTION_TYPE,
                    parameters: [instruction.creature, {type: "string", value: action_type_cost}]
                }
            ]
        }

        if (is_opportunity_attack) {
            const modified_power = {...power, instructions: remove_default_targeting_instruction(power.instructions)}
            vm_state.set_variable(power_label, {type: "power", value: modified_power})
        } else {
            vm_state.set_variable(power_label, {type: "power", value: power})
        }

        options.push({text: power.name, instructions, condition})
    }

    vm_state.add_child_instruction_frame({
        instructions: [{
            type: INSTRUCTION_TYPE.OPTIONS,
            options: [
                ...options,
                {
                    text: "End turn",
                    instructions: [
                        {
                            type: INSTRUCTION_TYPE.END_TURN
                        }
                    ],
                }
            ]
        }]
    })
}

const filter_powers = ({powers, filter}: { powers: Array<Power>, filter: InstructionAddPowers["filter"] }) => {
    switch (filter) {
        case "turn":
            return powers.filter(power => TURN_ACTION_TYPES.includes(power.type.action))
        case "melee_basic_attack":
            return powers.filter(power => power.type.traits.includes("melee_basic_attack"))
        default:
            assert_unreachable(`Can't filter but trait '${filter}'`)
    }
}

const remove_default_targeting_instruction = (instructions: Array<Instruction>) => {
    const index = instructions.findIndex(instruction =>
        instruction.type === INSTRUCTION_TYPE.SELECT_TARGET &&
        instruction.target_label === SYSTEM_KEYWORD.PRIMARY_TARGET
    )
    if (index === -1) return instructions
    return remove_from_array_by_index(instructions, index)
}