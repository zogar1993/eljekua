import type {AstNode} from "core/expressions/parser/nodes/AstNode";
import type {Power} from "core/virtual_machine/Power";
import {ACTION_TYPES_WITHOUT_ACTION_POOL} from "core/battlegrid/creatures/ActionType";
import type {Instruction, InstructionOptionsItem} from "core/virtual_machine/instructions/instructions";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {FUNCTION_NAME} from "core/expressions/function_names";

//TODO P0 this is al awful and we can probably get rid of the file
export const create_power_option = ({
                                        power,
                                        creature,
                                        skip_action_expenditure,
                                        initialization = [],
                                    }: {
    power: Power
    creature: AstNode
    skip_action_expenditure: boolean
    initialization?: Array<{ from_label: string, to_label: string }>
}): InstructionOptionsItem => ({
    text: power.name,
    instructions: create_power_use_instructions({power, initialization, skip_action_expenditure}),
    condition: create_power_option_condition({power, creature}),
})

const create_power_use_instructions = ({
                                           power,
                                           initialization = [],
                                           skip_action_expenditure,
                                       }: {
    power: Power
    initialization?: Array<{ from_label: string, to_label: string }>
    skip_action_expenditure: boolean
}): Array<Instruction> => [
    {
        type: INSTRUCTION_TYPE.EXECUTE_POWER,
        power_id: power.id,
        initialization,
        skip_action_expenditure,
    },
]

const create_power_option_condition = ({
                                           power,
                                           creature,
                                       }: {
    power: Power
    creature: AstNode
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
            type: "function",
            name: FUNCTION_NAME.CAN_EXPEND_POWER,
            parameters: [{type: "number", value: power.id}],
        }] : []),
        ...(!ACTION_TYPES_WITHOUT_ACTION_POOL.includes(power.type.action) ? [{
            type: "function" as const,
            name: FUNCTION_NAME.CAN_EXPEND_ACTION_TYPE,
            parameters: [creature, {type: "string" as const, value: power.type.action}],
        }] : []),
    ],
})