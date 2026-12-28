import {cast_boolean, cast_creature, cast_creatures, cast_number_resolved_expr, cast_power, cast_attack_d20_rolls} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionAssessAttackHitStatus} from "core/virtual_machine/instructions/instructions";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {Creature, remove_creature_statuses} from "core/battlegrid/creatures/Creature";
import {HIT_STATUS, HitStatus} from "core/virtual_machine/expressions/constants/HitStatus";
import type {ExprNumberResolved} from "core/virtual_machine/expressions/types";
import {to_hit_status_number} from "core/virtual_machine/expressions/hit_status_utils";
import {has_combat_advantage} from "core/battlegrid/queries/has_combat_advantage";
import {add_numbers_resolved} from "core/virtual_machine/expressions/number_utils";
import {get_creature_defense_for_attack} from "core/character_sheet/get_creature_defense";
import {assert_is_not_undefined} from "stdlib/assert";
import {VMState} from "core/virtual_machine/VMState";

export const interpret_assess_attack_hit_status = (props: InterpretInstructionProps<InstructionAssessAttackHitStatus>) => {
    const {instruction, game_state, game_queries, game_events} = props
    const {vm_state, battle_grid} = game_state
    const d20_rolls = cast_attack_d20_rolls(vm_state.get_variable(SYSTEM_KEYWORD.ATTACK_D20_ROLLS))
    const attacker = cast_creature(vm_state.get_variable(SYSTEM_KEYWORD.OWNER))
    const defenders = cast_creatures(vm_state.get_variable(instruction.defender_label))
    const power_name = cast_power(vm_state.get_variable(SYSTEM_KEYWORD.CURRENT_POWER)).name

    const roll_hit_statuses: Array<ExprNumberResolved> = []

    defenders.forEach(defender => {
        vm_state.set_variable(SYSTEM_KEYWORD.DEFENDER, {type: "creatures", value: [defender]})

        const attack_parts: Array<ExprNumberResolved> = []
        attack_parts.push(cast_number_resolved_expr(game_queries.evaluate(instruction.attack)))

        const d20_value = d20_rolls.get(defender)
        assert_is_not_undefined(d20_value)

        attack_parts.push({type: "number_resolved", value: d20_value, description: "d20"})

        for (const {rule} of attacker.statuses.get("gain_attack_bonus")) {
            game_state.vm_state.set_variables(rule.variables)

            if (rule.conditions.every(condition => cast_boolean(game_queries.evaluate(condition)))) {
                const part = cast_number_resolved_expr(game_queries.evaluate(rule.value))
                attack_parts.push({
                    ...part,
                    //TODO check these rule names, they don't seem appropriate
                    description: rule.name ?? part.description,
                })
            }
        }

        remove_creature_statuses({
            creature: attacker,
            type: "next_attack_roll_against_target",
            until_creature: attacker,
        })

        if (has_combat_advantage({attacker, defender, battle_grid, game_queries, vm_state}))
            attack_parts.push(COMBAT_ADVANTAGE)

        attack_parts.push(...get_mark_attack_penalty_parts({attacker, attack_targets: defenders, vm_state}))

        const attack = add_numbers_resolved(attack_parts)

        const defense_code = instruction.defense
        const defense = get_creature_defense_for_attack({defender, defense_code, attacker, game_queries, vm_state})
        const hit_status = get_hit_status({attack, defense, d20_value})

        roll_hit_statuses.push(to_hit_status_number(hit_status))

        game_events.on_creature_attacked.raise({
            creature: attacker,
            attack,
            hit_status,
            defender,
            defense,
            instruction,
            power_name,
        })
    })

    vm_state.set_variable(SYSTEM_KEYWORD.HIT_STATUS_DEFENDERS, {type: "creatures", value: defenders})
    vm_state.set_variable(SYSTEM_KEYWORD.HIT_STATUS_VALUES, {type: "numbers", value: roll_hit_statuses})
}

const COMBAT_ADVANTAGE: ExprNumberResolved = {
    type: "number_resolved",
    value: 2,
    description: "Combat Advantage",
}

const get_hit_status = ({
                            attack,
                            defense,
                            d20_value,
                        }: {
    attack: ExprNumberResolved
    defense: ExprNumberResolved
    d20_value: number
}): HitStatus => {
    const surpasses_defense = attack.value >= defense.value
    const is_critical_range = d20_value === 20

    return surpasses_defense
        ? is_critical_range ? HIT_STATUS.CRIT : HIT_STATUS.HIT
        : is_critical_range ? HIT_STATUS.HIT : HIT_STATUS.MISS
}


const MARK_PENALTY_PART: ExprNumberResolved = {
    type: "number_resolved",
    value: -2,
    description: "Mark",
}

const get_mark_attack_penalty_parts = ({
                                                  attacker,
                                                  attack_targets,
                                                  vm_state,
                                              }: {
    attacker: Creature
    attack_targets: Array<Creature>
    vm_state: VMState
}): Array<ExprNumberResolved> => {
    const parts: Array<ExprNumberResolved> = []

    for (const {rule} of attacker.statuses.get("marked")) {
        vm_state.set_variables(rule.variables)
        const marker_creature = rule.variables[SYSTEM_KEYWORD.MARKER_CREATURE]
        if (marker_creature === undefined) continue

        const marking_creatures = cast_creatures(marker_creature)
        const attack_includes_marker = attack_targets.some(target =>
            marking_creatures.some(marker => marker.id === target.id))

        if (!attack_includes_marker)
            parts.push(MARK_PENALTY_PART)
    }

    return parts
}
