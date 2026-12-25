import {
    cast_creature,
    cast_creatures,
    cast_number_expr,
    cast_number_resolved_expr,
    cast_numbers_resolved
} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {ExprNumberResolved} from "core/virtual_machine/expressions/types";
import {
    add_numbers_resolved,
    max_number_resolved,
    negate_number_resolved,
    resolve_number,
    subtract_numbers_resolved,
} from "core/virtual_machine/expressions/number_utils";
import type {Creature} from "core/battlegrid/creatures/Creature";
import {creature_rule_applies_to_damage_type} from "core/battlegrid/creatures/creature_rule";
import {evaluate_creature_rule_conditions} from "core/battlegrid/creatures/evaluate_creature_rule_conditions";
import type {InstructionApplyDamage} from "core/virtual_machine/instructions/instructions";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import type {GameQueries} from "core/game_state/GameQueries";
import type {VMState} from "core/virtual_machine/VMState";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {subtract_damage_from_creature} from "core/battlegrid/creatures/temporary_hit_points";
import {assert_have_equal_length} from "stdlib/assert";

export const interpret_apply_damage = ({
                                           instruction,
                                           game_queries,
                                           game_state,
                                           game_events,
                                       }: InterpretInstructionProps<InstructionApplyDamage>) => {
    const {vm_state} = game_state
    const damage_author = cast_creature(vm_state.get_variable(instruction.author_label))

    const target = cast_creature(vm_state.get_variable(instruction.target_label))

    //TODO hit status should be moved out of here all together
    if (vm_state.has_variable(SYSTEM_KEYWORD.HIT_STATUS_DEFENDERS) && vm_state.has_variable(SYSTEM_KEYWORD.HIT_STATUS_VALUES)) {
        const defenders = cast_creatures(vm_state.get_variable(SYSTEM_KEYWORD.HIT_STATUS_DEFENDERS))
        const hit_statuses = cast_numbers_resolved(vm_state.get_variable(SYSTEM_KEYWORD.HIT_STATUS_VALUES))
        assert_have_equal_length(defenders, hit_statuses)

        const index = defenders.indexOf(target)
        if (index === -1) return undefined
        const hit_status_value = hit_statuses[index]!.value

        if (hit_status_value === HIT_STATUS.MISS
            && target.data.archetypes.includes("minion")
            && instruction.is_damage_roll)
            return
    }

    let damage = resolve_number(cast_number_expr(game_queries.evaluate(instruction.value)))

    const modifier = get_damage_modifier({
        creature: target,
        damage_types: instruction.damage_types,
        attacker: damage_author,
        game_queries,
        vm_state,
    })


    const bonuses: Array<ExprNumberResolved> = []

    if (instruction.is_damage_roll) {
        //TODO check if needs to apply to multiple targets
        for (const status of damage_author.statuses.get("gain_damage_roll_bonus")) {
            const {rule} = status
            vm_state.set_variable(SYSTEM_KEYWORD.DEFENDER, {type: "creatures", value: [target]})
            if (!evaluate_creature_rule_conditions({rule, attacker: damage_author, game_queries, vm_state})) continue

            bonuses.push(rule.value)

            if (rule.consume_on_trigger)
                damage_author.statuses.remove(s => s === status)
        }
    }

    const damage_bonus = bonuses.length === 0 ? BASE_RESISTANCE : add_numbers_resolved(bonuses)

    damage = add_numbers_resolved([damage, modifier, damage_bonus])

    if (instruction.half_damage)
        damage = apply_half_damage(damage)

    subtract_damage_from_creature({creature: target, damage: damage.value})

    game_events.on_creature_received_damage.raise({
        creature: target,
        damage,
        is_damage_roll: instruction.is_damage_roll,
    })
}

const apply_half_damage = (number: ExprNumberResolved): ExprNumberResolved => ({
    type: "number_resolved",
    value: Math.floor(number.value / 2),
    params: [number],
    description: "half damage"
})

const effect_applies_to_damage_type = creature_rule_applies_to_damage_type

function get_modifier_for_damage_type({creature, attacker, damage_type, game_queries, vm_state}: {
    creature: Creature,
    attacker: Creature,
    damage_type: string | null
    game_queries: GameQueries
    vm_state: VMState
}) {
    vm_state.set_variable(SYSTEM_KEYWORD.STATUS_BEARER, {type: "creatures", value: [creature]})

    const type_resistances = get_creature_resistances({
        defender: creature,
        attacker,
        damage_type,
        game_queries,
        vm_state,
    })
    const type_vulnerabilities = get_creature_vulnerabilities({
        defender: creature,
        attacker,
        damage_type,
        game_queries,
        vm_state,
    })

    if (type_resistances.length === 0) {
        if (type_vulnerabilities.length === 0)
            return BASE_RESISTANCE
        else
            return max_number_resolved(type_vulnerabilities)
    } else {
        const resistance = max_number_resolved(type_resistances)
        if (type_vulnerabilities.length === 0)
            return negate_number_resolved(resistance)
        else
            return subtract_numbers_resolved(max_number_resolved(type_vulnerabilities), resistance)
    }
}

const get_damage_modifier = ({
                                 creature,
                                 damage_types,
                                 attacker,
                                 game_queries,
                                 vm_state,
                             }: {
    attacker: Creature
    creature: Creature
    damage_types: Array<string>
    game_queries: GameQueries
    vm_state: VMState
}): ExprNumberResolved => {
    if (damage_types.length === 0)
        return get_modifier_for_damage_type({creature, attacker, damage_type: null, game_queries, vm_state})

    if (damage_types.length === 1)
        return get_modifier_for_damage_type({creature, attacker, damage_type: damage_types[0], game_queries, vm_state})

    const modifiers = damage_types.map((damage_type) => get_modifier_for_damage_type({
        creature,
        attacker,
        damage_type,
        game_queries,
        vm_state,
    }))
    return max_number_resolved(modifiers)
}

export const BASE_RESISTANCE: ExprNumberResolved = {type: "number_resolved", description: "base resistance", value: 0}

const get_creature_resistances = ({
                                      defender,
                                      attacker,
                                      damage_type,
                                      game_queries,
                                      vm_state,
                                  }: {
    defender: Creature
    attacker: Creature
    damage_type: string | null
    game_queries: GameQueries
    vm_state: VMState
}) => {
    const type_resistances: Array<ExprNumberResolved> = []

    //todo constant rules and statuses could be merged, as status with permanent duration
    for (const rule of defender.constant_rules) {
        if (rule.type === "gain_resistance" && effect_applies_to_damage_type(rule, damage_type)) {
            vm_state.set_variables(rule.variables)
            type_resistances.push(cast_number_resolved_expr(game_queries.evaluate(rule.value)))
        }
    }

    for (const {rule} of defender.statuses.get("gain_resistance"))
        if (evaluate_creature_rule_conditions({rule, attacker, game_queries, vm_state})
            && effect_applies_to_damage_type(rule, damage_type)) {
            vm_state.set_variables(rule.variables)
            type_resistances.push(cast_number_resolved_expr(game_queries.evaluate(rule.value)))
        }

    return type_resistances
}

const get_creature_vulnerabilities = ({
                                          defender,
                                          attacker,
                                          damage_type,
                                          game_queries,
                                          vm_state,
                                      }: {
    defender: Creature
    attacker: Creature
    damage_type: string | null
    game_queries: GameQueries
    vm_state: VMState
}) => {
    const type_vulnerabilities: Array<ExprNumberResolved> = []

    for (const rule of defender.constant_rules) {
        if (rule.type === "gain_vulnerability" && effect_applies_to_damage_type(rule, damage_type)) {
            vm_state.set_variables(rule.variables)
            type_vulnerabilities.push(cast_number_resolved_expr(game_queries.evaluate(rule.value)))
        }
    }

    for (const {rule} of defender.statuses.get("gain_vulnerability"))
        if (evaluate_creature_rule_conditions({rule, attacker, game_queries, vm_state})
            && effect_applies_to_damage_type(rule, damage_type)) {
            vm_state.set_variables(rule.variables)
            type_vulnerabilities.push(cast_number_resolved_expr(game_queries.evaluate(rule.value)))
        }

    return type_vulnerabilities
}

