import {transform_power_ir_into_vm_representation} from "core/expressions/parser/transform_power_ir_into_vm_representation";
import {create_game_events} from "core/events/GameEvents";
import {create_game_state} from "core/game_state/GameState";
import {create_game_queries} from "core/game_state/GameQueries";
import {create_instruction_loop} from "core/instruction_loop";
import {create_add_creature_to_game} from "core/use_cases/add_creature_to_game";
import {create_start_battle} from "core/use_cases/start_battle";
import {create_set_current_turn_to_creature} from "core/use_cases/gameplay/set_current_turn_to_creature";
import {ATTRIBUTES} from "core/character_sheet/attributes";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {INTERACTION_NONE, INTERACTION_TYPE} from "core/interactions/Interactions";
import type {CreatureData} from "core/battlegrid/creatures/CreatureData";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import type {IRPower} from "core/types";

const SCALED_ATTACK_IR: IRPower = {
    name: "Scaled Attack",
    type: {action: "standard", cooldown: "at-will", attack: true},
    targeting: {targeting_type: "melee_weapon", target_type: "enemy", amount: 1},
    damage: {lvl_1: "1", lvl_21: "21"},
    roll: {
        attack: "str",
        defense: "ac",
        hit: [
            {
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value: "primary_damage",
                target_label: "primary_target",
            },
        ],
    },
}

const create_scaled_attack_creature = ({name, level, position}: {
    name: string
    level: number
    position: {x: number, y: number, footprint: 1}
}) => {
    const game_events = create_game_events()
    const game_state = create_game_state({game_events, battle_grid_size: {x: 10, y: 10}})
    game_state.settings.attack_roll_resolution = ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS
    const game_queries = create_game_queries({game_state})
    const instruction_loop = create_instruction_loop({game_state, game_queries, game_events})
    const add_creature_to_game = create_add_creature_to_game({game_state, game_events})
    const set_current_turn_to_creature = create_set_current_turn_to_creature({game_state, game_events})
    const start_battle = create_start_battle({game_state, instruction_loop, game_events})
    const power = transform_power_ir_into_vm_representation(SCALED_ATTACK_IR)

    const data: CreatureData = {
        name,
        template: null,
        position,
        size: "medium",
        image: "",
        speed: 5,
        hp_current: 10,
        hp_max: 10,
        level,
        team: 1,
        race: null,
        playable_race: null,
        character_class: null,
        attributes: Object.fromEntries(Object.values(ATTRIBUTES).map(attribute => [attribute, 14])) as CreatureData["attributes"],
        trained_skills: [],
        skills: {},
        powers: [power],
        archetypes: [],
        constant_rules: [],
        modifiers: [],
        languages: [],
        initiative_modifier: null,
    }

    add_creature_to_game({data: data})
    add_creature_to_game({
        data: {
            ...data,
            name: "enemy",
            position: {x: 1, y: 1, footprint: 1},
            team: 2,
            level: 1,
            powers: [],
        },
    })

    const attacker = game_state.creatures.get_all().find(creature => creature.data.name === name)!
    const enemy = game_state.creatures.get_all().find(creature => creature.data.name === "enemy")!

    start_battle()
    game_state.available_interaction.set_available_interactions(INTERACTION_NONE)
    set_current_turn_to_creature({creature: attacker})
    instruction_loop.run()
    instruction_loop.select({type: INTERACTION_TYPE.OPTION_SELECT, option: "Scaled Attack"})
    instruction_loop.select({type: INTERACTION_TYPE.SELECT_CREATURE, creature_id: enemy!.id})
    instruction_loop.select({
        type: INTERACTION_TYPE.HIT_STATUS_SELECT,
        attack_rolls: [{creature_id: enemy!.id, hit_status: HIT_STATUS.HIT}],
    })

    return enemy!
}

describe("transform_primary_damage", () => {
    test("uses lvl_1 damage below level 21", () => {
        const enemy = create_scaled_attack_creature({name: "low_level", level: 1, position: {x: 0, y: 1, footprint: 1}})

        expect(enemy.data.hp_current).toBe(9)
    })

    test("uses lvl_21 damage at level 21", () => {
        const enemy = create_scaled_attack_creature({name: "high_level", level: 21, position: {x: 0, y: 2, footprint: 1}})

        expect(enemy.data.hp_current).toBe(-11)
    })
})