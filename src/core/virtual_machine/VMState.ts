import type {Expr} from "core/virtual_machine/expressions/types";
import type {Instruction} from "core/virtual_machine/instructions/instructions";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import type {GameEvents} from "core/events/GameEvents";
import {
    assert_are_equal,
    assert_has_length_one,
    assert_is_not_empty,
    assert_is_not_null,
    assert_is_type,
    assert_unreachable,
} from "stdlib/assert";

export const create_vm_state = ({game_events}: { game_events: GameEvents }) => {
    const instruction_frames: Array<InstructionFrame> = []
    const variable_scopes: Array<Map<string, Expr>> = []

    const push_variable_scope = (variables: Record<string, Expr>) => {
        const scope = new Map<string, Expr>(Object.entries(variables))
        variable_scopes.push(scope)
    }

    const get_current_scope = () => variable_scopes[variable_scopes.length - 1]

    const get_variable_or_null = (name: string) => {
        const variable = get_current_scope().get(name)
        return variable ?? null
    }

    const get_variable = (name: string) => {
        const variable = get_variable_or_null(name)
        assert_is_not_null(variable, `Variable "${name}" not found in current scope`)
        return variable
    }

    const has_variable = (name: string): boolean => get_current_scope().has(name)

    const set_variable = (name: string, value: Expr) => {
        get_current_scope().set(name, value)
        game_events.on_vm_variable_set.raise([name, value])
    }

    const set_variables = (variables: Record<string, Expr>) => {
        for (const [label, value] of Object.entries(variables))
            set_variable(label, value)
    }

    const add_scoped_instruction_frame = ({instructions, variables}: {
        instructions: ReadonlyArray<Instruction>,
        variables: Record<string, Expr>
    }) => {
        const frame = {
            instructions,
            current_instruction: 0,
            variable_scope_index: variable_scopes.length,
            is_child: false
        }
        push_variable_scope(variables)
        instruction_frames.push(frame)
        game_events.on_instruction_frame_added.raise({frame, variables: get_current_scope()})
    }

    const add_child_instruction_frame = ({instructions}: { instructions: ReadonlyArray<Instruction> }) => {
        assert_is_not_empty(variable_scopes)
        assert_is_not_empty(instruction_frames)

        const frame = {
            instructions,
            current_instruction: 0,
            variable_scope_index: variable_scopes.length - 1,
            is_child: true
        }

        assert_are_equal(frame.variable_scope_index, get_current_frame().variable_scope_index)

        instruction_frames.push(frame)

        game_events.on_instruction_frame_added.raise({frame, variables: new Map()})
    }

    const get_current_frame = () => {
        assert_is_not_empty(instruction_frames)
        return instruction_frames[instruction_frames.length - 1]
    }

    const pop_instruction_frame = () => {
        assert_is_not_empty(instruction_frames)
        const frame = instruction_frames.pop()

        if (!frame!.is_child) {
            assert_is_not_empty(variable_scopes)
            variable_scopes.pop()
        }
    }

    const peek = (): Instruction => {
        while (instruction_frames.length > 0) {
            const frame = get_current_frame()

            if (frame.instructions.length > frame.current_instruction) {
                game_events.on_instruction_pointer_changed.raise(frame)
                return frame.instructions[frame.current_instruction]
            }

            pop_instruction_frame()

            game_events.on_instruction_frame_popped.raise()
        }
        return assert_unreachable("no instructions left")
    }

    const get_acting_creature = () => {
        const expr = get_variable(SYSTEM_KEYWORD.OWNER)
        assert_is_type(expr, "creatures")
        assert_has_length_one(expr.value)
        return expr.value[0]
    }

    const jump = (offset: number) => {
        const frame = get_current_frame()
        frame.current_instruction += offset
    }

    const clear = () => {
        while (instruction_frames.length > 0)
            instruction_frames.pop()
        while (variable_scopes.length > 0)
            variable_scopes.pop()
        game_events.on_vm_state_cleared.raise()
    }

    return {
        add_scoped_instruction_frame,
        add_child_instruction_frame,
        clear,

        peek,
        jump,

        get_acting_creature,

        get_variable,
        set_variable,
        has_variable,

        pop_instruction_frame,
        set_variables,
    }
}

export type VMState = ReturnType<typeof create_vm_state>

export type InstructionFrame = {
    current_instruction: number
    instructions: ReadonlyArray<Instruction>
    variable_scope_index: number
    is_child: boolean
}
