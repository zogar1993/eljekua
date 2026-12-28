import {
    Power,
    transform_power_ir_into_vm_representation,
} from "core/expressions/parser/transform_power_ir_into_vm_representation";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";
import {ATTRIBUTES} from "core/character_sheet/attributes";
import type {CreatureData} from "core/battlegrid/creatures/CreatureData";
import type {CreatureRuleGainAttackBonus} from "core/battlegrid/creatures/creature_rule";
import {to_ast} from "core/expressions/parser/to_ast";
import {create_creature_test_helpers} from "tests/utils/creature_test_helpers";
import {create_test_game} from "tests/utils/create_test_game";

const POSITION_ATTACKER = {x: 2, y: 2, footprint: 1} as const
const POSITION_DEFENDER = {x: 3, y: 2, footprint: 1} as const

const ZERO_ATTRIBUTES = Object.fromEntries(
    Object.values(ATTRIBUTES).map(attribute => [attribute, 10]),
) as CreatureData["attributes"]

let attack_total: number | undefined
let start_battle: ReturnType<typeof create_test_game>["start_battle"]
let given_a_creature_is_created: ReturnType<typeof create_creature_test_helpers>["given_a_creature_is_created"]
let when_creature: ReturnType<typeof create_creature_test_helpers>["when_creature"]

beforeEach(() => {
    attack_total = undefined
    const test_game = create_test_game({attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.RIGGED_ROLL})
    test_game.game_events.on_creature_attacked.add_handler(({attack}) => {
        attack_total = attack.value
    })
    start_battle = test_game.start_battle
    const helpers = create_creature_test_helpers({...test_game, default_attribute_value: 10})
    given_a_creature_is_created = helpers.given_a_creature_is_created
    when_creature = helpers.when_creature
})

describe("attack roll modifier", () => {
    test("adds its value to the final attack roll when the creature attacks", () => {
        given_a_creature_is_created({
            name: "linuar",
            position: POSITION_ATTACKER,
            team: 1,
            attributes: ZERO_ATTRIBUTES,
            powers: [MELEE_ATTACK],
            constant_rules: [ATTACK_ROLL_BONUS("2")],
        })
        given_a_creature_is_created({
            name: "ragoz",
            position: POSITION_DEFENDER,
            team: 2,
            attributes: ZERO_ATTRIBUTES,
        })
        start_battle()

        when_creature("linuar").selects_action("Attack")
        when_creature("linuar").selects_target("ragoz")
        when_creature("linuar").rolls_d20_against("ragoz", 10)

        expect(attack_total).toBe(12)
    })

    test("evaluates its value expression at runtime", () => {
        given_a_creature_is_created({
            name: "linuar",
            position: POSITION_ATTACKER,
            team: 1,
            attributes: ZERO_ATTRIBUTES,
            powers: [MELEE_ATTACK],
            constant_rules: [ATTACK_ROLL_BONUS("$add(2, 3)")],
        })
        given_a_creature_is_created({
            name: "ragoz",
            position: POSITION_DEFENDER,
            team: 2,
            attributes: ZERO_ATTRIBUTES,
        })
        start_battle()

        when_creature("linuar").selects_action("Attack")
        when_creature("linuar").selects_target("ragoz")
        when_creature("linuar").rolls_d20_against("ragoz", 10)

        expect(attack_total).toBe(15)
    })
})

const ATTACK_ROLL_BONUS = (value: string, name = "Attack Roll Modifier"): CreatureRuleGainAttackBonus => ({
    name,
    type: "gain_attack_bonus",
    value: to_ast(value),
    conditions: [],
    variables: {},
})

const MELEE_ATTACK: Power = transform_power_ir_into_vm_representation({
    name: "Attack",
    type: {action: "standard", cooldown: "at-will", attack: true},
    targeting: {targeting_type: "melee_weapon", target_type: "enemy", amount: 1},
    roll: {
        attack: "0",
        defense: "ac",
        hit: [
            {
                type: "apply_damage",
                value: "1",
                target_label: "primary_target",
            },
        ],
    },
})