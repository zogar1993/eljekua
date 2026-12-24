import {create_action_log} from "web/core/action_log/ActionLog";
import type {Creature} from "core/battlegrid/creatures/Creature";
import {transform_ir_powers} from "core/expressions/parser/transform_ir_powers";
import type {Monster} from "data/monsters/Monster";
import {evil_ritualist} from "data/monsters/EvilRitualist";
import type {CreatureData} from "core/battlegrid/creatures/CreatureData";
import {
    transform_creature_rule,
    transform_modifier,
} from "core/expressions/parser/transform_creature_ir";
import {
    transform_power_ir_into_vm_representation
} from "core/expressions/parser/transform_power_ir_into_vm_representation";
import {create_hit_status_buttons_ui} from "web/core/hit_status_buttons/HitStatusButtonsUI";
import {create_d20_roll_buttons_ui} from "web/core/d20_roll_buttons/D20RollButtonsUI";
import {ATTRIBUTES} from "core/character_sheet/attributes";
import {create_initiative_order_ui} from "web/core/initiative_order/InitiativeOrderUI";
import {create_add_creature_to_game} from "core/use_cases/add_creature_to_game";
import {create_start_battle} from "core/use_cases/start_battle";
import {create_instruction_loop} from "core/instruction_loop";
import {create_game_queries} from "core/game_state/GameQueries";
import {create_instruction_visualizer} from "web/core/instruction_visualizer/instruction_visualizer";
import {create_set_current_turn_to_creature} from "core/use_cases/gameplay/set_current_turn_to_creature";
import {create_game_events} from "core/events/GameEvents";
import {create_game_state} from "core/game_state/GameState";
import type {PositionFootprintOne} from "core/battlegrid/Position";
import {OPAQUE_SOLID_WALL, OPAQUE_TRANSVERSABLE_WALL} from "core/battlegrid/Structure";
import type {Structure} from "core/battlegrid/Structure";
import {initialize_battle_grid_ui} from "web/core/battle_grid/BattleGridUI";
import {create_option_buttons_ui} from "web/core/creature_option_buttons/CreatureOptionButtons";
import {power as sure_strike} from "data/powers/fighter/sure_strike";
import {power as cleave} from "data/powers/fighter/cleave";
import {power as reaping_strike} from "data/powers/fighter/reaping_strike";
import {power as tide_of_iron} from "data/powers/fighter/tide_of_iron";
import {power as brash_strike} from "data/powers/fighter/brash_strike";
import {power as crushing_surge} from "data/powers/fighter/crushing_surge";
import {power as resolute_shield} from "data/powers/fighter/resolute_shield";
import {power as shield_faint} from "data/powers/fighter/shield_faint";
import {power as astral_seal} from "data/powers/cleric/astral_seal";
import {power as cause_fear} from "data/powers/cleric/cause_fear";
import {power as lance_of_faith} from "data/powers/cleric/lance_of_faith";
import {power as blessing_of_battle} from "data/powers/cleric/blessing_of_battle";
import {power as blessing_of_knowledge} from "data/powers/cleric/blessing_of_knowledge";
import {power as blessing_of_law} from "data/powers/cleric/blessing_of_law";
import {power as blessing_of_light} from "data/powers/cleric/blessing_of_light";
import {power as blessing_of_wrath} from "data/powers/cleric/blessing_of_wrath";
import {power as blessing_of_the_wild} from "data/powers/cleric/blessing_of_the_wild";
import {power as priests_shield} from "data/powers/cleric/priests_shield";
import {power as righteous_brand} from "data/powers/cleric/righteous_brand";
import {power as shadow_storm} from "data/powers/assassin/shadow_storm";

const game_events = create_game_events()
const game_state = create_game_state({game_events, battle_grid_size: {x: 10, y: 10}})

const game_queries = create_game_queries({game_state})

const instruction_loop = create_instruction_loop({game_state, game_queries, game_events})

const battle_grid_ui = initialize_battle_grid_ui({game_state, game_events, game_input: instruction_loop})
create_option_buttons_ui({game_events, game_input: instruction_loop})
create_hit_status_buttons_ui({game_events, game_inputs: instruction_loop})
create_d20_roll_buttons_ui({game_events, game_inputs: instruction_loop})
create_initiative_order_ui({game_events})
create_instruction_visualizer({game_events})
create_action_log({game_events})

const set_current_turn_to_creature = create_set_current_turn_to_creature({game_state, game_events})

const add_creature = create_add_creature_to_game({game_state, game_events})
const start_battle = create_start_battle({game_state, instruction_loop, game_events})

;(window as any).init_demo = () => {
    const bob = build_character({
        name: "axe",
        position: {x: 1, y: 2, footprint: 1},
        image: `url("/public/war-axe.svg")`,
        speed: 5,
        hp_current: 7,
        hp_max: 10,
        level: 20,
        attributes: Object.fromEntries(Object.values(ATTRIBUTES).map(attr => [attr, 14])) as Creature["data"]["attributes"],
        powers: transform_ir_powers([
            sure_strike,
            cleave,
            reaping_strike,
            tide_of_iron,
            brash_strike,
            crushing_surge,
            resolute_shield,
            shield_faint,
        ]),
        team: 1
    })
    const maik = build_character({
        name: "staff",
        position: {x: 0, y: 1, footprint: 1},
        image: `url("/public/wizard-staff.svg")`,
        speed: 2,
        hp_current: 10,
        hp_max: 10,
        level: 1,
        attributes: Object.fromEntries(Object.values(ATTRIBUTES).map(attr => [attr, 14])) as Creature["data"]["attributes"],
        powers: transform_ir_powers([astral_seal, blessing_of_battle, blessing_of_knowledge, blessing_of_law, blessing_of_light, blessing_of_the_wild, blessing_of_wrath, cause_fear, lance_of_faith, priests_shield, righteous_brand]),
        team: 1
    })

    const shadow = build_character({
        name: "dagger",
        position: {x: 0, y: 0, footprint: 1},
        image: `url("/public/crossbow.svg")`,
        speed: 6,
        hp_current: 8,
        hp_max: 8,
        level: 1,
        attributes: Object.fromEntries(Object.values(ATTRIBUTES).map(attr => [attr, 14])) as Creature["data"]["attributes"],
        powers: transform_ir_powers([shadow_storm]),
        team: 1,
    })

    const ritualist = build_monster(evil_ritualist, {
        position: {x: 3, y: 3, footprint: 1},
        image: `url("/public/wizard-staff.svg")`,
        team: 2,
    })

    place_structure({x: 2, y: 2, footprint: 1}, OPAQUE_SOLID_WALL)
    place_structure({x: 2, y: 3, footprint: 1}, OPAQUE_SOLID_WALL)
    place_structure({x: 4, y: 3, footprint: 1}, OPAQUE_TRANSVERSABLE_WALL)
    place_x_separator({x: 1, y: 2, footprint: 1}, OPAQUE_SOLID_WALL)
    place_y_separator({x: 3, y: 2, footprint: 1}, OPAQUE_SOLID_WALL)
    battle_grid_ui.sync_structures()

    add_creature({data: bob})
    add_creature({data: maik})
    add_creature({data: shadow})
    add_creature({data: ritualist})

    start_battle()
}

;(window as any).add_character = (data: CreatureData) => {
    add_creature({data})
}

;(window as any).start = () => {
    start_battle()
}

;(window as any).set_current_turn = (name: string) => {
    const creature = game_state.creatures.get_all().find(creature => creature.data.name === name)
    if (!creature) {
        console.log(`Creature with name '${name}' not found`)
        return
    }
    set_current_turn_to_creature({creature})
}

const place_structure = (position: PositionFootprintOne, structure: Structure) => {
    game_state.battle_grid.get_square(position).structure = structure
}

const place_x_separator = (position: PositionFootprintOne, structure: Structure) => {
    game_state.battle_grid.get_separator_x_axis(position).structure = structure
}

const place_y_separator = (position: PositionFootprintOne, structure: Structure) => {
    game_state.battle_grid.get_separator_y_axis(position).structure = structure
}

const build_character = (
    data: Omit<Partial<CreatureData>, "position"> & Pick<CreatureData, "name" | "position">
): CreatureData => {
    return {
        name: data.name,
        template: data.template ?? null,
        position: data.position,
        size: data.size ?? "medium",
        image: data.image ?? `url("/public/saber-and-pistol.svg")`,
        speed: data.speed ?? 5,
        hp_current: data.hp_current ?? 10,
        hp_max: data.hp_max ?? 10,
        level: data.level ?? 1,
        team: data.team ?? null,
        race: data.race ?? null,
        playable_race: data.playable_race ?? null,
        character_class: data.character_class ?? null,
        attributes: data.attributes ?? Object.fromEntries(Object.values(ATTRIBUTES).map(attr => [attr, 14])) as Creature["data"]["attributes"],
        trained_skills: data.trained_skills ?? [],
        skills: data.skills ?? {},
        powers: data.powers ?? [],
        archetypes: [],
        constant_rules: data.constant_rules ?? [],
        modifiers: data.modifiers ?? [],
        languages: data.languages ?? [],
        initiative_modifier: data.initiative_modifier ?? null,
    }
}

const build_monster = (
    monster: Monster,
    overrides: Pick<CreatureData, "position"> & Partial<Omit<CreatureData, "position">>,
): CreatureData => {
    return {
        name: overrides.name ?? monster.template,
        template: overrides.template ?? monster.template,
        position: overrides.position,
        size: overrides.size ?? monster.size,
        image: overrides.image ?? `url("/public/saber-and-pistol.svg")`,
        speed: overrides.speed ?? monster.speed,
        hp_current: overrides.hp_current ?? monster.hp,
        hp_max: overrides.hp_max ?? monster.hp,
        level: overrides.level ?? monster.level,
        team: overrides.team ?? null,
        race: overrides.race ?? monster.race,
        playable_race: overrides.playable_race ?? null,
        character_class: null,
        attributes: overrides.attributes ?? monster.attributes,
        trained_skills: overrides.trained_skills ?? [],
        skills: overrides.skills ?? monster.skills ?? {},
        archetypes: overrides.archetypes ?? monster.archetypes,
        constant_rules: overrides.constant_rules ?? monster.constant_rules.map(transform_creature_rule),
        modifiers: overrides.modifiers ?? monster.modifiers?.map(transform_modifier) ?? [],
        languages: overrides.languages ?? monster.languages,
        powers: overrides.powers ?? monster.powers.map(transform_power_ir_into_vm_representation),
        initiative_modifier: overrides.initiative_modifier ?? monster.initiative,
    }
}

(window as any).init_demo()