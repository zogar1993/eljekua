import type {CreatureData} from "core/battlegrid/creatures/CreatureData";
import type {Creature} from "core/battlegrid/creatures/Creature";
import type {Position} from "core/battlegrid/Position";
import {positions_share_surface} from "core/battlegrid/Position";
import {create_game_events} from "core/events/GameEvents";
import {create_game_state} from "core/game_state/GameState";
import {create_game_queries} from "core/game_state/GameQueries";
import type {Power} from "core/expressions/parser/transform_power_ir_into_vm_representation";
import {create_instruction_loop} from "core/instruction_loop";
import {create_add_creature_to_game} from "core/use_cases/add_creature_to_game";
import {create_start_battle} from "core/use_cases/start_battle";
import {create_set_current_turn_to_creature} from "core/use_cases/gameplay/set_current_turn_to_creature";
import type {
    IRInstruction,
    IRPower,
    IRPowerTest,
    IRPowerTestAssertion,
    IRPowerTestCreature,
    IRPowerTestStep,
} from "core/types";
import {IR_INSTRUCTION_TYPE} from "core/types";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {INTERACTION_NONE, INTERACTION_TYPE} from "core/interactions/Interactions";
import {ATTRIBUTES} from "core/character_sheet/attributes";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";
import {
    assert,
    assert_are_equal,
    assert_is_not_undefined,
    assert_is_type,
} from "stdlib/assert";
import {AssertionError} from "stdlib/AssertionError";

export const run_power_tests = ({power_ir, power}: { power_ir: IRPower, power: Power }) => {
    if (power_ir.tests === undefined) return

    for (const test of power_ir.tests)
        run_power_test({power_name: power_ir.name, power, test})
}

const run_power_test = ({power_name, power, test}: {
    power_name: string,
    power: Power,
    test: IRPowerTest,
}) => {
    try {
        const context = create_power_test_context(test)
        const creatures = setup_creatures({context, test, power})
        execute_steps({context, creatures, steps: test.steps})
        run_assertions({context, creatures, assertions: test.assertions})
    } catch (error) {
        if (error instanceof AssertionError)
            throw new AssertionError(`Power '${power_name}' test '${test.name}': ${error.message}`)

        if (error instanceof Error)
            throw new AssertionError(`Power '${power_name}' test '${test.name}': ${error.message}`)

        throw error
    }
}

type PowerTestContext = ReturnType<typeof create_power_test_context>

const create_power_test_context = (test: IRPowerTest) => {
    const game_events = create_game_events()
    const game_state = create_game_state({
        game_events,
        battle_grid_size: test.battle_grid_size ?? {x: 10, y: 10},
    })
    game_state.settings.attack_roll_resolution =
        test.attack_roll_resolution ?? ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS

    const game_queries = create_game_queries({game_state})
    const instruction_loop = create_instruction_loop({game_state, game_queries, game_events})
    const add_creature_to_game = create_add_creature_to_game({game_state, game_events})
    const set_current_turn_to_creature = create_set_current_turn_to_creature({game_state, game_events})
    const start_battle = create_start_battle({game_state, instruction_loop, game_events})

    return {
        game_state,
        creatures: game_state.creatures,
        instruction_loop,
        add_creature_to_game,
        set_current_turn_to_creature,
        start_battle,
    }
}

const setup_creatures = ({
                             context,
                             test,
                             power,
                         }: {
    context: PowerTestContext,
    test: IRPowerTest,
    power: Power,
}) => {
    const result = new Map<string, Creature>()

    for (const creature_ir of test.creatures) {
        const data = create_creature_data_from_ir({creature_ir, power})
        context.add_creature_to_game({data})
        const creature = context.creatures.get_all().find(c => c.data.name === creature_ir.name)
        assert_is_not_undefined(creature)
        result.set(creature_ir.name, creature)
    }

    return result
}

const create_creature_data_from_ir = ({
                                          creature_ir,
                                          power,
                                      }: {
    creature_ir: IRPowerTestCreature,
    power: Power,
}): CreatureData => ({
    name: creature_ir.name,
    template: null,
    position: creature_ir.position,
    size: creature_ir.size ?? "medium",
    image: "",
    speed: creature_ir.speed ?? 5,
    hp_current: creature_ir.hp_current ?? 10,
    hp_max: creature_ir.hp_max ?? 10,
    level: creature_ir.level ?? 1,
    team: creature_ir.team ?? null,
    race: null,
    attributes: Object.fromEntries(
        Object.values(ATTRIBUTES).map(attribute => [attribute, 14]),
    ) as CreatureData["attributes"],
    trained_skills: [],
    skills: {},
    powers: creature_ir.role === "owner" ? [power] : [],
    archetypes: [],
    constant_rules: [],
    modifiers: [],
    languages: [],
    initiative_modifier: null,
})

const execute_steps = ({
                           context,
                           creatures,
                           steps,
                       }: {
    context: PowerTestContext,
    creatures: Map<string, Creature>,
    steps: Array<IRPowerTestStep>,
}) => {
    for (const step of steps)
        execute_step({context, creatures, step})
}

const execute_step = ({
                          context,
                          creatures,
                          step,
                      }: {
    context: PowerTestContext,
    creatures: Map<string, Creature>,
    step: IRPowerTestStep,
}) => {
    const get_creature = (name: string): Creature => {
        const creature = creatures.get(name)
        if (creature === undefined)
            throw new AssertionError(`creature "${name}" not found in test setup`)
        return creature
    }

    switch (step.step) {
        case "start_battle":
            context.start_battle()
            break
        case "turn": {
            const creature = get_creature(step.creature)
            context.game_state.available_interaction.set_available_interactions(INTERACTION_NONE)
            context.set_current_turn_to_creature({creature})
            context.instruction_loop.run()
            break
        }
        case "select_option":
            assert_acting_creature(context, get_creature(step.creature))
            context.instruction_loop.select({type: INTERACTION_TYPE.OPTION_SELECT, option: step.option})
            break
        case "select_target":
            assert_acting_creature(context, get_creature(step.creature))
            context.instruction_loop.select({
                type: INTERACTION_TYPE.SELECT_CREATURE,
                creature_id: get_creature(step.target).id,
            })
            break
        case "select_hit":
            assert_acting_creature(context, get_creature(step.creature))
            context.instruction_loop.select({
                type: INTERACTION_TYPE.HIT_STATUS_SELECT,
                attack_rolls: [{creature_id: get_creature(step.target).id, hit_status: step.hit_status}],
            })
            break
        case "select_path":
            assert_acting_creature(context, get_creature(step.creature))
            context.instruction_loop.select({type: INTERACTION_TYPE.SELECT_PATH, path: step.path})
            break
    }
}

const run_assertions = ({
                            context,
                            creatures,
                            assertions,
                        }: {
    context: PowerTestContext,
    creatures: Map<string, Creature>,
    assertions: Array<IRPowerTestAssertion>,
}) => {
    for (const assertion of assertions)
        run_assertion({context, creatures, assertion})
}

const run_assertion = ({
                           context,
                           creatures,
                           assertion,
                       }: {
    context: PowerTestContext,
    creatures: Map<string, Creature>,
    assertion: IRPowerTestAssertion,
}) => {
    const get_creature = (name: string): Creature => {
        const creature = creatures.get(name)
        if (creature === undefined)
            throw new AssertionError(`creature "${name}" not found in test setup`)
        return creature
    }

    switch (assertion.assert) {
        case "position": {
            const creature = get_creature(assertion.creature)
            assert_position_equal(creature.data.position, assertion.at)
            break
        }
        case "hp":
            assert_are_equal(get_creature(assertion.creature).data.hp_current, assertion.hp_current)
            break
        case "options_include": {
            const options = get_current_option_texts(context)
            for (const option of assertion.options)
                assert(options.includes(option), () => `expected option "${option}" to be available, got ${JSON.stringify(options)}`)
            break
        }
        case "options_exclude": {
            const options = get_current_option_texts(context)
            for (const option of assertion.options)
                assert(!options.includes(option), () => `expected option "${option}" to not be available, got ${JSON.stringify(options)}`)
            break
        }
        case "interaction":
            assert_are_equal(context.game_state.available_interaction.get_current().type, assertion.type)
            break
        case "can_select_option": {
            const interaction = context.game_state.available_interaction.get_current()
            assert_is_type(interaction, INTERACTION_TYPE.OPTION_SELECT)
            const option = interaction.available_options.find(o => o.text === assertion.option)
            assert_is_not_undefined(option)
            break
        }
    }
}

const get_current_option_texts = (context: PowerTestContext): Array<string> => {
    const interaction = context.game_state.available_interaction.get_current()
    if (interaction.type !== INTERACTION_TYPE.OPTION_SELECT) return []
    return interaction.available_options.map(option => option.text)
}

const assert_acting_creature = (context: PowerTestContext, creature: Creature) => {
    assert_are_equal(context.game_state.vm_state.get_acting_creature().data.name, creature.data.name)
}

const assert_position_equal = (actual: Position, expected: Position) => {
    assert(
        positions_share_surface(actual, expected),
        () => `expected position ${position_label(expected)}, got ${position_label(actual)}`,
    )
}

const position_label = (position: Position) => `(${position.x}, ${position.y})`

export const collect_nested_ir_powers = (power: IRPower): Array<IRPower> =>
    collect_ir_powers_from_instructions([
        ...collect_instruction_lists(power.roll?.hit),
        ...collect_instruction_lists(power.roll?.miss),
        ...collect_instruction_lists(power.roll?.before_consequences),
        ...collect_instruction_lists(power.effect),
    ])

const collect_instruction_lists = (instructions: Array<IRInstruction> | undefined): Array<Array<IRInstruction>> =>
    instructions === undefined ? [] : [instructions]

const collect_ir_powers_from_instructions = (instruction_lists: Array<Array<IRInstruction>>): Array<IRPower> => {
    const nested: Array<IRPower> = []

    const visit = (instructions: Array<IRInstruction>) => {
        for (const instruction of instructions) {
            if (instruction.type === INSTRUCTION_TYPE.SAVE_VARIABLE && "power" in instruction)
                nested.push(instruction.power)

            if (instruction.type === INSTRUCTION_TYPE.OPTIONS)
                for (const option of instruction.options)
                    visit(option.instructions)

            if (instruction.type === IR_INSTRUCTION_TYPE.CONDITION) {
                visit(instruction.instructions_true)
                if (instruction.instructions_false !== undefined)
                    visit(instruction.instructions_false)
            }
        }
    }

    for (const instructions of instruction_lists)
        visit(instructions)

    return nested
}