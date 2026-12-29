import type {CreatureData} from "core/battlegrid/creatures/CreatureData";
import {restore_creature_actions, type Creature} from "core/battlegrid/creatures/Creature";
import type {Position} from "core/battlegrid/Position";
import {positions_share_surface} from "core/battlegrid/Position";
import {create_game_events} from "core/events/GameEvents";
import {create_game_state} from "core/game_state/GameState";
import {cast_creatures, create_game_queries} from "core/game_state/GameQueries";
import type {Power} from "core/expressions/parser/transform_power_ir_into_vm_representation";
import {transform_power_ir_into_vm_representation} from "core/expressions/parser/transform_power_ir_into_vm_representation";
import {power as melee_basic_attack_ir} from "data/basic_powers/melee_basic_attack";
import {create_instruction_loop} from "core/instruction_loop";
import {create_add_creature_to_game} from "core/use_cases/add_creature_to_game";
import {create_start_battle} from "core/use_cases/start_battle";
import {create_set_current_turn_to_creature} from "core/use_cases/gameplay/set_current_turn_to_creature";
import type {
    PowerDefinitionTest,
    PowerDefinitionTestAssertion,
    PowerDefinitionTestCreature,
    PowerDefinitionTestStep,
} from "core/types";
import {INTERACTION_NONE, INTERACTION_TYPE} from "core/interactions/Interactions";
import {ATTRIBUTES} from "core/character_sheet/attributes";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";
import {get_creature_defense_for_attack} from "core/character_sheet/get_creature_defense";
import {has_combat_advantage} from "core/battlegrid/queries/has_combat_advantage";
import type {CreatureRuleTrigger} from "core/battlegrid/creatures/creature_rule";
import type {StatusRuleType} from "core/battlegrid/creatures/StatusCollection";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import {
    assert,
    assert_are_equal,
    assert_is_not_undefined,
    assert_is_type,
} from "stdlib/assert";
import {AssertionError} from "stdlib/AssertionError";

export const run_power_test = ({power_name, power, test}: {
    power_name: string,
    power: Power,
    test: PowerDefinitionTest,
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

const create_power_test_context = (test: PowerDefinitionTest) => {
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
    test: PowerDefinitionTest,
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

const MELEE_BASIC_ATTACK_POWER = transform_power_ir_into_vm_representation(melee_basic_attack_ir)

const create_creature_data_from_ir = ({
                                          creature_ir,
                                          power,
                                      }: {
    creature_ir: PowerDefinitionTestCreature,
    power: Power,
}): CreatureData => ({
    name: creature_ir.name,
    template: creature_ir.template ?? null,
    position: creature_ir.position,
    size: creature_ir.size ?? "medium",
    image: "",
    speed: creature_ir.speed ?? 5,
    hp_current: creature_ir.hp_current ?? 10,
    hp_max: creature_ir.hp_max ?? 10,
    level: creature_ir.level ?? 1,
    team: creature_ir.team ?? null,
    race: null,
    playable_race: null,
    character_class: null,
    attributes: Object.fromEntries(
        Object.values(ATTRIBUTES).map(attribute => [attribute, 14]),
    ) as CreatureData["attributes"],
    trained_skills: [],
    skills: {},
    powers: [
        ...(creature_ir.role === "owner" ? [power] : []),
        ...(creature_ir.include_basic_attacks ? [MELEE_BASIC_ATTACK_POWER] : []),
    ],
    archetypes: creature_ir.archetypes ?? [],
    constant_rules: [],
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
    steps: Array<PowerDefinitionTestStep>,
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
    step: PowerDefinitionTestStep,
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
        case "set_turn": {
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
        case "select_area":
            assert_acting_creature(context, get_creature(step.creature))
            context.instruction_loop.select({type: INTERACTION_TYPE.SELECT_AREA, center: step.center})
            break
        case "grant_actions":
            restore_creature_actions({creature: get_creature(step.creature), actions: step.actions})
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
    assertions: Array<PowerDefinitionTestAssertion>,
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
    assertion: PowerDefinitionTestAssertion,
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
        case "temporary_hit_points":
            assert_are_equal(get_creature(assertion.creature).temporary_hit_points, assertion.value)
            break
        case "creature_can_be_targeted": {
            const interaction = context.game_state.available_interaction.get_current()
            assert_is_type(interaction, INTERACTION_TYPE.SELECT_CREATURE)
            const creature = get_creature(assertion.creature)
            const is_targetable = interaction.clickable.some(position =>
                positions_share_surface(position, creature.data.position),
            )
            assert_are_equal(is_targetable, assertion.value)
            break
        }
        case "hp_at_least": {
            const hp_current = get_creature(assertion.creature).data.hp_current
            assert(
                hp_current >= assertion.hp_current,
                () => `expected "${assertion.creature}" hp >= ${assertion.hp_current}, got ${hp_current}`,
            )
            break
        }
        case "defense_against": {
            const defender = get_creature(assertion.defender)
            const attacker = get_creature(assertion.attacker)
            const game_queries = create_game_queries({game_state: context.game_state})
            const defense = get_creature_defense_for_attack({
                defender,
                defense_code: assertion.defense,
                attacker,
                game_queries,
                vm_state: context.game_state.vm_state,
            })
            assert_are_equal(defense.value, assertion.value)
            break
        }
        case "has_combat_advantage": {
            const attacker = get_creature(assertion.attacker)
            const defender = get_creature(assertion.defender)
            const game_queries = create_game_queries({game_state: context.game_state})
            const result = has_combat_advantage({
                attacker,
                defender,
                battle_grid: context.game_state.battle_grid,
                game_queries,
                vm_state: context.game_state.vm_state,
            })
            assert_are_equal(result, assertion.value)
            break
        }
        case "status_count": {
            const creature = get_creature(assertion.creature)
            assert_are_equal(count_creature_statuses(creature, assertion.rule_type, assertion.trigger), assertion.count)
            break
        }
        case "marked_by": {
            const creature = get_creature(assertion.creature)
            const expected_marker = get_creature(assertion.marker_creature)
            const marked_statuses = creature.statuses.get("marked")
            assert_are_equal(marked_statuses.length, 1)
            const rule = marked_statuses[0].rule
            assert(rule.type === "marked", () => `expected marked rule on "${assertion.creature}"`)
            const marker_creature = rule.variables[SYSTEM_KEYWORD.MARKER_CREATURE]
            assert_is_not_undefined(marker_creature)
            const marking_creatures = cast_creatures(marker_creature)
            assert_are_equal(marking_creatures.length, 1)
            assert_are_equal(marking_creatures[0].id, expected_marker.id)
            break
        }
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

const count_creature_statuses = (
    creature: Creature,
    rule_type: StatusRuleType,
    trigger?: CreatureRuleTrigger,
): number => {
    let count = 0
    for (const status of creature.statuses) {
        if (status.rule.type !== rule_type) continue
        if (trigger !== undefined && status.rule.type === "trigger_instructions" && status.rule.trigger !== trigger)
            continue
        count++
    }
    return count
}