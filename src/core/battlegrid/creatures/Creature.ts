import type {CreatureData} from "core/battlegrid/creatures/CreatureData";
import type {CreatureRule} from "core/battlegrid/creatures/creature_rule";
import type {ActionType} from "core/battlegrid/creatures/ActionType";
import {ACTION_TYPE_EXPENDITURE_ORDER} from "core/battlegrid/creatures/ActionType";
import type {Power} from "core/virtual_machine/Power";
import {StatusCollection} from "core/battlegrid/creatures/StatusCollection";
import {remove_from_array_at_index} from "stdlib/array";
import {assert_unreachable} from "stdlib/assert";
import {compile_powers} from "core/compiler/compile_powers";
import {power as walk} from "data/basic_powers/walk";
import {power as shift} from "data/basic_powers/shift";
import {power as melee_basic_attack} from "data/basic_powers/melee_basic_attack";
import {power as bull_rush} from "data/basic_powers/bull_rush";
import {power as opportunity_attack} from "data/basic_powers/opportunity_attack";
import {resolve_playable_race_constant_rules} from "data/races/resolve_playable_race_constant_rules";

const BASIC_MOVEMENT_ACTIONS = compile_powers([walk, shift])
const BASIC_ATTACK_ACTIONS = compile_powers([melee_basic_attack, bull_rush, opportunity_attack])

export type Status = {
    durations: Array<StatusDuration>
    rule: CreatureRule
}

export type StatusDuration = {
    until: "next_turn_end" | "turn_start" | "turn_end" | "next_attack_roll_against_target" | "encounter_end",
    creature?: Creature
}

export const create_creature = ({id, data}: { id: number, data: CreatureData }) => {
    const basic_powers = data.template === null
        ? [...BASIC_MOVEMENT_ACTIONS, ...BASIC_ATTACK_ACTIONS]
        : [...BASIC_MOVEMENT_ACTIONS]
    const {constant_rules, powers, ...creature_data} = data
    const d = {...creature_data, powers: [...basic_powers, ...powers]}
    const playable_race_constant_rules = data.playable_race !== null
        ? resolve_playable_race_constant_rules(data.playable_race)
        : []
    const statuses = new StatusCollection()
    for (const rule of [...playable_race_constant_rules, ...constant_rules])
        statuses.add({rule, durations: []})
    return {
        id,
        data: d,
        statuses,
        available_actions: [] as Array<ActionType>,
        used_power_ids: [] as Array<Power["id"]>,
        temporary_hit_points: 0,
    }
}

export const has_creature_used_power = ({creature, power}: { creature: Creature, power: Power }) =>
    creature.used_power_ids.includes(power.id)

export const can_creature_expend_power = ({creature, power}: { creature: Creature, power: Power }) =>
    power.type.cooldown === "at-will" || !has_creature_used_power({creature, power})

//TODO P0 we shouldnt need this, as it removes assert and concentrates power logic where it is not needed
export const mark_creature_power_used = ({creature, power}: { creature: Creature, power: Power }) => {
    if (power.type.cooldown === "at-will") return
    if (!has_creature_used_power({creature, power}))
        creature.used_power_ids.push(power.id)
}

export type Creature = ReturnType<typeof create_creature>

//TODO P1 add weapon types
export const has_creature_equipped = () => false

export const get_creature_half_level = ({creature}: { creature: Creature }) =>
    Math.floor(creature.data.level / 2)

export const get_creature_attribute_mod = ({creature, attribute_code}: {
    creature: Creature,
    attribute_code: keyof Creature["data"]["attributes"]
}) =>
    Math.floor((creature.data.attributes[attribute_code] - 10) / 2)

export const add_creature_status = ({creature, status}: { creature: Creature, status: Status }) => {
    creature.statuses.add(status)
}

export const remove_creature_statuses = ({creature, type, until_creature}: {
    creature: Creature,
    type: StatusDuration["until"],
    until_creature: Creature | undefined
}) => {
    const matches_creature_condition = (c: Creature | undefined) => c === undefined || c === until_creature
    const duration_expired = (d: StatusDuration) => d.until === type && matches_creature_condition(d.creature)
    creature.statuses.remove(status => status.durations.some(duration_expired))
}

export const has_creature_action_available = ({creature, action}: { creature: Creature, action: ActionType }) => {
    for (const expenditure of ACTION_TYPE_EXPENDITURE_ORDER[action])
        if (creature.available_actions.some(available => available === expenditure))
            return true
    return false
}

export const expend_creature_action = ({creature, action}: { creature: Creature, action: ActionType }) => {
    for (const expenditure of ACTION_TYPE_EXPENDITURE_ORDER[action]) {
        const index = creature.available_actions.indexOf(expenditure)

        if (index >= 0) {
            remove_from_array_at_index(creature.available_actions, index)
            return
        }
    }
    assert_unreachable(`Expected "${action}" to be available for "${creature.data.name}"`)
}

export const restore_creature_actions = ({creature, actions}: { creature: Creature, actions: Array<ActionType> }) => {
    for (const action of actions)
        if (!creature.available_actions.includes(action))
            creature.available_actions.push(action)
}
