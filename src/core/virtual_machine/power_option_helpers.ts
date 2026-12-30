import type {AstNode} from "core/expressions/parser/nodes/AstNode";
import type {Power} from "core/virtual_machine/Power";
import type {ActionType} from "core/battlegrid/creatures/ActionType";
import {ACTION_TYPE} from "core/battlegrid/creatures/ActionType";
import type {Instruction, InstructionOptionsItem} from "core/virtual_machine/instructions/instructions";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {FUNCTION_NAME} from "core/expressions/function_names";
//TODO P0 this is al awful and we can probably get rid of the file
const ACTION_TYPES_WITHOUT_ACTION_POOL: Array<ActionType> = [ACTION_TYPE.FREE] as const

export const create_power_option = ({
                                        power,
                                        creature,
                                        action_type_cost,
                                        initialization = [],
                                    }: {
    power: Power
    creature: AstNode
    action_type_cost: ActionType
    initialization?: Array<{ from_label: string, to_label: string }>
}): InstructionOptionsItem => ({
    text: power.name,
    instructions: create_power_use_instructions({power, action_type_cost, initialization}),
    condition: create_power_option_condition({power, creature, action_type_cost}),
})

const create_power_use_instructions = ({
                                           power,
                                           action_type_cost,
                                           initialization = [],
                                       }: {
    power: Power
    action_type_cost: ActionType
    initialization?: Array<{ from_label: string, to_label: string }>
}): Array<Instruction> => [
    ...(!ACTION_TYPES_WITHOUT_ACTION_POOL.includes(action_type_cost) ? [{
        type: INSTRUCTION_TYPE.EXPEND_ACTION,
        action_type: action_type_cost,
    } as const] : []),
    {
        type: INSTRUCTION_TYPE.EXECUTE_POWER,
        power_id: power.id,
        power_variable_label: null,
        initialization,
    },
]

const create_power_option_condition = ({
                                           power,
                                           creature,
                                           action_type_cost,
                                       }: {
    power: Power
    creature: AstNode
    action_type_cost: ActionType
}): AstNode => ({
    type: "function",
    name: "and",
    parameters: [
        {
            type: "function",
            name: FUNCTION_NAME.HAS_VALID_TARGETING,
            parameters: [{type: "number", value: power.id}],
        },
        ...(power.type.cooldown !== "at-will" ? [{
            type: "function" as const,
            name: FUNCTION_NAME.CAN_EXPEND_POWER,
            parameters: [{type: "number", value: power.id}],
        }] : []),
        ...(!ACTION_TYPES_WITHOUT_ACTION_POOL.includes(action_type_cost) ? [{
            type: "function" as const,
            name: FUNCTION_NAME.CAN_EXPEND_ACTION_TYPE,
            parameters: [creature, {type: "string" as const, value: action_type_cost}],
        }] : []),
    ],
})