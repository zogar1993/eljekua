import {cast_creatures, cast_number_resolved_expr, type GameQueries} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import {add_creature_status, type Creature, type StatusDuration} from "core/battlegrid/creatures/Creature";
import type {CreatureRule} from "core/battlegrid/creatures/creature_rule";
import type {InstructionApplyStatus} from "core/virtual_machine/instructions/instructions";
import type {VMState} from "core/virtual_machine/VMState";
import {assert_unreachable} from "stdlib/assert";
import {transform_record_values} from "stdlib/record";

export const interpret_apply_status = ({
                                           instruction,
                                           game_state,
                                           game_queries,
                                       }: InterpretInstructionProps<InstructionApplyStatus>) => {
    const {vm_state} = game_state
    const targets = cast_creatures(game_queries.evaluate(instruction.target))
    const power_owner = vm_state.get_acting_creature()

    for (const target of targets)
        add_creature_status({
            creature: target,
            status: interpret_status_effect({instruction, game_queries, power_owner, vm_state})
        })
}

const interpret_status_effect = ({instruction, game_queries, power_owner, vm_state}: {
    instruction: InstructionApplyStatus,
    power_owner: Creature,
    game_queries: GameQueries,
    vm_state: VMState,
}) => ({
    rule: interpret_creature_rule({instruction, game_queries, vm_state}),
    durations: interpret_duration({duration: instruction.duration, power_owner})
})

const interpret_duration = ({duration, power_owner}: {
    duration: InstructionApplyStatus["duration"],
    power_owner: Creature
}): Array<StatusDuration> => {
    return duration.map(duration => {
        switch (duration) {
            case "until_start_of_your_next_turn":
                return {
                    until: "turn_start",
                    creature: power_owner
                }
            case "until_start_of_next_turn":
                return {
                    until: "turn_start"
                }
            case "until_end_of_your_next_turn":
                return {
                    until: "next_turn_end",
                    creature: power_owner
                }
            case "until_your_next_attack_roll_against_target":
                return {
                    until: "next_attack_roll_against_target",
                    creature: power_owner
                }
            case "until_end_of_encounter":
                return {
                    until: "encounter_end",
                }
            default:
                assert_unreachable(`duration '${duration}' not supported`)
        }
    })
}

const interpret_creature_rule = ({instruction, game_queries, vm_state}: {
    instruction: InstructionApplyStatus,
    game_queries: GameQueries,
    vm_state: VMState,
}): CreatureRule => {
    const conditions = instruction.conditions
    const variables = transform_record_values(instruction.variables, (key) => vm_state.get_variable(key))
    const {status} = instruction

    switch (status.type) {
        case "grant_combat_advantage":
            return {
                type: "grant_combat_advantage",
                conditions,
                variables
            }
        case "gain_attack_bonus":
            return {
                type: "gain_attack_bonus",
                value: cast_number_resolved_expr(game_queries.evaluate(status.value)),
                conditions,
                variables,
            }
        case "apply_defense_modifier":
            return {
                type: "apply_defense_modifier",
                defenses: status.defenses,
                value: cast_number_resolved_expr(game_queries.evaluate(status.value)),
                conditions,
                variables,
            }
        case "gain_resistance":
            return {
                type: "gain_resistance",
                against_damage_types: status.against_damage_types,
                value: cast_number_resolved_expr(game_queries.evaluate(status.value)),
                conditions,
                variables,
            }
        case "gain_vulnerability":
            return {
                type: "gain_vulnerability",
                against_damage_types: status.against_damage_types,
                value: cast_number_resolved_expr(game_queries.evaluate(status.value)),
                conditions,
                variables,
            }
        case "on_hit":
            return {
                type: "on_hit",
                consume_on_trigger: status.consume_on_trigger,
                instructions: status.instructions,
                conditions,
                variables,
            }
        case "on_attack":
            return {
                type: "on_attack",
                consume_on_trigger: status.consume_on_trigger,
                instructions: status.instructions,
                conditions,
                variables,
            }
        case "slowed":
            return {
                type: "slowed",
                conditions,
                variables
            }
        default:
            assert_unreachable(`could not interpret status '${JSON.stringify(status)}'`)
    }
}