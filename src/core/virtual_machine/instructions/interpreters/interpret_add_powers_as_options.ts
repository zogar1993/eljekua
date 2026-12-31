import {cast_creature} from "core/game_state/GameQueries";
import type {InterpretInstructionProps} from "core/virtual_machine/instructions/InterpretInstructionProps";
import type {InstructionAddPowers, InstructionOptionsItem} from "core/virtual_machine/instructions/instructions";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {TURN_ACTION_TYPES} from "core/battlegrid/creatures/ActionType";
import type {Power} from "core/virtual_machine/Power";
import {can_creature_expend_power} from "core/battlegrid/creatures/Creature";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {assert_unreachable} from "stdlib/assert";
import {create_power_option} from "core/virtual_machine/power_option_helpers";

export const interpret_add_powers_as_options = ({
                                                    instruction,
                                                    game_state,
                                                    game_queries
                                                }: InterpretInstructionProps<InstructionAddPowers>) => {
    const {vm_state} = game_state
    const creature = cast_creature(game_queries.evaluate(instruction.creature))
    const filtered_powers = filter_powers({powers: creature.data.powers, filter: instruction.filter})
        .filter(power => can_creature_expend_power({creature, power}))

    const {skip_action_expenditure} = instruction
    const initialization = skip_action_expenditure ? [{
        from_label: SYSTEM_KEYWORD.TRIGGER_ACTIVATOR,
        to_label: SYSTEM_KEYWORD.PRIMARY_TARGET,
    }] : []

    const options: Array<InstructionOptionsItem> = []

//TODO P0 these changes seem ugly on oportunity attack
    for (const power of filtered_powers) {
        options.push(create_power_option({
            power,
            creature: instruction.creature,
            //TODO initialization could simply be variables as it is how it is named otherwise
            initialization,
            skip_action_expenditure,
        }))
    }

    vm_state.add_child_instruction_frame({
        instructions: [{
            type: INSTRUCTION_TYPE.OPTIONS,
            options: [
                ...options,
                {
                    text: "End turn",
                    instructions: [
                        {
                            type: INSTRUCTION_TYPE.END_TURN
                        }
                    ],
                }
            ]
        }]
    })
}

const filter_powers = ({powers, filter}: { powers: Array<Power>, filter: InstructionAddPowers["filter"] }) => {
    switch (filter) {
        case "turn":
            return powers.filter(power => TURN_ACTION_TYPES.includes(power.type.action))
        case "melee_basic_attack":
            return powers.filter(power => power.type.traits.includes("melee_basic_attack"))
        default:
            assert_unreachable(`Can't filter but trait '${filter}'`)
    }
}