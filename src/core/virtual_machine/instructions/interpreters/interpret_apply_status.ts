import {cast_creature, cast_creatures, cast_number_resolved_expr, type GameQueries} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import {add_creature_status, type Creature, type StatusDuration} from "core/battlegrid/creatures/Creature";
import type {CreatureRule} from "core/battlegrid/creatures/creature_rule";
import type {InstructionApplyStatus} from "core/virtual_machine/instructions/instructions";
import {assert_unreachable} from "stdlib/assert";
import {transform_record_values} from "stdlib/record";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {Expr} from "core/virtual_machine/expressions/types";

export const interpret_apply_status = ({
                                           instruction,
                                           game_state,
                                           game_queries,
                                       }: InterpretInstructionProps<InstructionApplyStatus>) => {
    const {vm_state} = game_state
    const targets = cast_creatures(game_queries.evaluate(instruction.target))
    const power_owner = vm_state.get_acting_creature()


    for (const target of targets) {
        const variables = transform_record_values(instruction.variables, (key) => vm_state.get_variable(key))
        variables[SYSTEM_KEYWORD.STATUS_AUTHOR] = vm_state.get_variable(SYSTEM_KEYWORD.OWNER)
        variables[SYSTEM_KEYWORD.STATUS_BEARER] = {type: "creatures", value: [target]}

        add_creature_status({
            creature: target,
            status: {
                rule: interpret_creature_rule({instruction, game_queries, variables}),
                durations: interpret_duration({duration: instruction.duration, power_owner, variables})
            }
        })
    }
}

const interpret_duration = ({duration, power_owner, variables}: {
    duration: InstructionApplyStatus["duration"],
    power_owner: Creature,
    variables: Record<string, Expr>,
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
                    creature: get_attack_roll_duration_creature({variables, power_owner}),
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

const get_attack_roll_duration_creature = ({variables, power_owner}: {
    variables: Record<string, Expr>,
    power_owner: Creature,
}): Creature => {
    const afflicted_creature = variables["#afflicted_creature"]
    if (afflicted_creature !== undefined)
        return cast_creature(afflicted_creature)

    return power_owner
}

const interpret_creature_rule = ({instruction, game_queries, variables}: {
    instruction: InstructionApplyStatus,
    game_queries: GameQueries,
    variables: Record<string, Expr>,
}): CreatureRule => {
    const scope = {
        conditions: instruction.conditions,
        variables,
    }
    const {status} = instruction

    switch (status.type) {
        case "grant_combat_advantage":
        case "slowed":
        case "on_hit":
        case "on_attack":
            return {...status, ...scope}
        case "gain_attack_bonus":
        case "gain_resistance":
        case "gain_vulnerability":
        case "apply_defense_modifier":
            return {
                ...status,
                value: cast_number_resolved_expr(game_queries.evaluate(status.value)),
                ...scope,
            }
        case "gain_damage_roll_bonus":
            return {
                ...status,
                value: cast_number_resolved_expr(game_queries.evaluate(status.value)),
                consume_on_trigger: status.consume_on_trigger,
                ...scope,
            }
        default:
            assert_unreachable(`could not interpret status '${JSON.stringify(status)}'`)
    }
}