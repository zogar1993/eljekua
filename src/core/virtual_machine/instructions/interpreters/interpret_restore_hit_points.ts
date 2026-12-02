import {cast_creature, cast_number_expr} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import {resolve_number} from "core/virtual_machine/expressions/number_utils";
import type {InstructionRestoreHitPoints} from "core/virtual_machine/instructions/instructions";

export const interpret_restore_hit_points = ({
                                                 instruction,
                                                 game_state,
                                                 game_queries,
                                                 game_events,
                                             }: InterpretInstructionProps<InstructionRestoreHitPoints>) => {
    const {vm_state} = game_state
    const target = cast_creature(vm_state.get_variable(instruction.target_label))
    const amount = resolve_number(cast_number_expr(game_queries.evaluate(instruction.value))).value

    if (amount <= 0) return

    const actual_amount = Math.min(target.data.hp_max - target.data.hp_current, amount)
    target.data.hp_current = target.data.hp_current + actual_amount

    game_events.on_creature_regained_hitpoints.raise({creature: target, amount: actual_amount})
}