import {cast_creature} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionTriggerOnBeingHit} from "core/virtual_machine/instructions/instructions";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import type {Expr} from "core/virtual_machine/expressions/types";
import {CREATURE_RULE_TRIGGER} from "core/battlegrid/creatures/creature_rule";
import {interpret_trigger} from "core/virtual_machine/instructions/interpreters/interpret_trigger";
import {can_creature_expend_power} from "core/battlegrid/creatures/Creature";
import type {Power} from "core/virtual_machine/Power";
import {create_power_option} from "core/virtual_machine/power_option_helpers";

export const interpret_trigger_on_being_hit = ({
                                                   game_state,
                                                   game_queries,
                                                   instruction,
                                               }: InterpretInstructionProps<InstructionTriggerOnBeingHit>) => {
    const {vm_state} = game_state
    const attacker = cast_creature(vm_state.get_variable(SYSTEM_KEYWORD.OWNER))
    const defender = cast_creature(vm_state.get_variable(instruction.defender_label))

    const variables: Record<string, Expr> = {}
    variables[SYSTEM_KEYWORD.ATTACKER] = {type: "creatures", value: [attacker]}
    variables[SYSTEM_KEYWORD.DEFENDER] = {type: "creatures", value: [defender]}
    const trigger = CREATURE_RULE_TRIGGER.ON_BEING_HIT

    interpret_trigger({creature: defender, trigger, variables, game_queries, vm_state})

    //TODO P0 review creature power usage further
    const powers = defender.data.powers.filter(power =>
        is_on_being_hit_trigger_power(power) && can_creature_expend_power({creature: defender, power}),
    )

    if (powers.length === 0) return

    variables[SYSTEM_KEYWORD.OWNER] = {type: "creatures", value: [defender]}
    variables[SYSTEM_KEYWORD.TRIGGER_ACTIVATOR] = {type: "creatures", value: [attacker]}
    variables[SYSTEM_KEYWORD.TRIGGER_OWNER] = {type: "creatures", value: [defender]}
    vm_state.add_scoped_instruction_frame({
        variables,
        instructions: [{
            type: INSTRUCTION_TYPE.OPTIONS,
            options: [
                ...powers.map(power => create_power_option({
                    power,
                    creature: {type: "keyword", value: SYSTEM_KEYWORD.OWNER},
                    action_type_cost: power.type.action,
                    initialization: [
                        {from_label: SYSTEM_KEYWORD.TRIGGER_ACTIVATOR, to_label: SYSTEM_KEYWORD.TRIGGER_ACTIVATOR},
                        {from_label: SYSTEM_KEYWORD.TRIGGER_OWNER, to_label: SYSTEM_KEYWORD.TRIGGER_OWNER},
                    ],
                })),
                {text: "Ignore", instructions: []},
            ],
        }],
    })
}

const is_on_being_hit_trigger_power = (power: Power) => {
    const targeting = power.targeting
    if (targeting === null || targeting.targeting_type !== "custom") return false
    const {targets} = targeting
    return targets.type === "keyword" && targets.value === SYSTEM_KEYWORD.TRIGGER_ACTIVATOR
}