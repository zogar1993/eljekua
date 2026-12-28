import {
    Power,
    transform_power_ir_into_vm_representation,
} from "core/expressions/parser/transform_power_ir_into_vm_representation";
import {add_creature_status, type Creature} from "core/battlegrid/creatures/Creature";
import {INTERACTION_TYPE} from "core/interactions/Interactions";
import {ATTACK_ROLL_RESOLUTION_MODE} from "core/settings/AttackRollResolutionMode";
import {ATTRIBUTES} from "core/character_sheet/attributes";
import type {CreatureData} from "core/battlegrid/creatures/CreatureData";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import type {ExprNumberResolved} from "core/virtual_machine/expressions/types";
import {create_creature_test_helpers} from "tests/utils/creature_test_helpers";
import {create_test_game} from "tests/utils/create_test_game";

const MELEE_MARKED_POSITION = {x: 2, y: 2, footprint: 1} as const
const MELEE_MARKER_POSITION = {x: 3, y: 2, footprint: 1} as const
const MELEE_OTHER_POSITION = {x: 4, y: 2, footprint: 1} as const

const BURST_MARKED_POSITION = {x: 0, y: 2, footprint: 1} as const
const BURST_MARKER_POSITION = {x: 2, y: 2, footprint: 1} as const
const BURST_OTHER_POSITION = {x: 3, y: 2, footprint: 1} as const
const BURST_CENTER = BURST_MARKER_POSITION

const ZERO_ATTRIBUTES = Object.fromEntries(
    Object.values(ATTRIBUTES).map(attribute => [attribute, 10]),
) as CreatureData["attributes"]

let last_attack: ExprNumberResolved | undefined
let attacks_against_defenders: Array<ExprNumberResolved> = []
let start_battle: ReturnType<typeof create_test_game>["start_battle"]
let instruction_loop: ReturnType<typeof create_test_game>["instruction_loop"]
let given_a_creature_is_created: ReturnType<typeof create_creature_test_helpers>["given_a_creature_is_created"]
let given_creature: ReturnType<typeof create_creature_test_helpers>["given_creature"]
let when_creature: ReturnType<typeof create_creature_test_helpers>["when_creature"]
let get_creature_by_name: (name: string) => Creature

beforeEach(() => {
    last_attack = undefined
    attacks_against_defenders = []
    const test_game = create_test_game({attack_roll_resolution: ATTACK_ROLL_RESOLUTION_MODE.RIGGED_ROLL})
    test_game.game_events.on_creature_attacked.add_handler(({attack}) => {
        last_attack = attack
        attacks_against_defenders.push(attack)
    })
    start_battle = test_game.start_battle
    instruction_loop = test_game.instruction_loop
    const helpers = create_creature_test_helpers({...test_game, default_attribute_value: 10})
    given_a_creature_is_created = helpers.given_a_creature_is_created
    given_creature = helpers.given_creature
    when_creature = helpers.when_creature
    get_creature_by_name = (name: string) => {
        const creature = test_game.creatures.get_all().find(c => c.data.name === name)
        if (!creature) throw new Error(`creature "${name}" not found`)
        return creature
    }
})

describe("marked attack penalty", () => {
    test("applies -2 when the marked creature attacks without targeting the marking creature", () => {
        given_a_creature_is_created({
            name: "marked",
            position: MELEE_MARKED_POSITION,
            team: 2,
            attributes: ZERO_ATTRIBUTES,
            powers: [MELEE_ATTACK],
        })
        given_a_creature_is_created({
            name: "marker",
            position: MELEE_MARKER_POSITION,
            team: 1,
            attributes: ZERO_ATTRIBUTES,
        })
        given_a_creature_is_created({
            name: "other",
            position: MELEE_OTHER_POSITION,
            team: 1,
            attributes: ZERO_ATTRIBUTES,
        })
        start_battle()
        apply_marked_status({
            target: get_creature_by_name("marked"),
            marker_creature: get_creature_by_name("marker"),
        })
        given_creature("marked").is_in_its_turn()

        when_creature("marked").selects_action("Attack")
        when_creature("marked").selects_target("other")
        when_creature("marked").rolls_d20_against("other", 10)

        expect(last_attack?.value).toBe(8)
        expect(mark_penalty(last_attack)).toBe(-2)
    })

    test("does not apply a penalty when the marked creature attacks the marking creature", () => {
        given_a_creature_is_created({
            name: "marked",
            position: MELEE_MARKED_POSITION,
            team: 2,
            attributes: ZERO_ATTRIBUTES,
            powers: [MELEE_ATTACK],
        })
        given_a_creature_is_created({
            name: "marker",
            position: MELEE_MARKER_POSITION,
            team: 1,
            attributes: ZERO_ATTRIBUTES,
        })
        start_battle()
        apply_marked_status({
            target: get_creature_by_name("marked"),
            marker_creature: get_creature_by_name("marker"),
        })
        given_creature("marked").is_in_its_turn()

        when_creature("marked").selects_action("Attack")
        when_creature("marked").selects_target("marker")
        when_creature("marked").rolls_d20_against("marker", 10)

        expect(last_attack?.value).toBe(10)
        expect(mark_penalty(last_attack)).toBe(0)
    })

    test("does not apply a penalty on an area burst that includes the marker and another target", () => {
        given_a_creature_is_created({
            name: "marked",
            position: BURST_MARKED_POSITION,
            team: 2,
            attributes: ZERO_ATTRIBUTES,
            powers: [AREA_BURST_ATTACK],
        })
        given_a_creature_is_created({
            name: "marker",
            position: BURST_MARKER_POSITION,
            team: 1,
            attributes: ZERO_ATTRIBUTES,
        })
        given_a_creature_is_created({
            name: "other",
            position: BURST_OTHER_POSITION,
            team: 1,
            attributes: ZERO_ATTRIBUTES,
        })
        start_battle()
        apply_marked_status({
            target: get_creature_by_name("marked"),
            marker_creature: get_creature_by_name("marker"),
        })
        given_creature("marked").is_in_its_turn()

        const marker = get_creature_by_name("marker")
        const other = get_creature_by_name("other")

        when_creature("marked").selects_action("Burst")
        instruction_loop.select({type: INTERACTION_TYPE.SELECT_AREA, center: BURST_CENTER})
        instruction_loop.select({
            type: INTERACTION_TYPE.D20_ROLL_SELECT,
            d20_rolls: [
                {creature_id: marker.id, value: 10},
                {creature_id: other.id, value: 10},
            ],
        })

        expect(attacks_against_defenders).toHaveLength(2)
        for (const attack of attacks_against_defenders) {
            expect(attack.value).toBe(10)
            expect(mark_penalty(attack)).toBe(0)
        }
    })
})

describe("only one mark", () => {
    test("replacing a mark keeps a single marked status with the new marking creature", () => {
        given_a_creature_is_created({
            name: "marked",
            position: MELEE_MARKED_POSITION,
            team: 2,
            attributes: ZERO_ATTRIBUTES,
            powers: [MELEE_ATTACK],
        })
        given_a_creature_is_created({
            name: "first_marker",
            position: MELEE_MARKER_POSITION,
            team: 1,
            attributes: ZERO_ATTRIBUTES,
        })
        given_a_creature_is_created({
            name: "second_marker",
            position: MELEE_OTHER_POSITION,
            team: 1,
            attributes: ZERO_ATTRIBUTES,
        })
        start_battle()
        const marked = get_creature_by_name("marked")
        apply_marked_status({target: marked, marker_creature: get_creature_by_name("first_marker")})
        apply_marked_status({target: marked, marker_creature: get_creature_by_name("second_marker")})

        expect(marked.statuses.get("marked").length).toBe(1)

        given_creature("marked").is_in_its_turn()
        when_creature("marked").selects_action("Attack")
        when_creature("marked").selects_target("second_marker")
        when_creature("marked").rolls_d20_against("second_marker", 10)

        expect(mark_penalty(last_attack)).toBe(0)
    })
})

const apply_marked_status = ({
    target,
    marker_creature,
}: {
    target: Creature
    marker_creature: Creature
}) => {
    target.statuses.remove(status => status.rule.type === "marked")
    add_creature_status({
        creature: target,
        status: {
            durations: [],
            rule: {
                type: "marked",
                conditions: [],
                variables: {
                    [SYSTEM_KEYWORD.MARKER_CREATURE]: {type: "creatures", value: [marker_creature]},
                },
            },
        },
    })
}

const mark_penalty = (attack: ExprNumberResolved | undefined): number => {
    if (!attack?.params) return 0
    return attack.params
        .filter((part): part is ExprNumberResolved => part.type === "number_resolved" && part.description === "Mark")
        .reduce((total, part) => total + part.value, 0)
}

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

const AREA_BURST_ATTACK: Power = transform_power_ir_into_vm_representation({
    name: "Burst",
    type: {action: "standard", cooldown: "at-will", attack: true},
    targeting: {
        targeting_type: "area_burst",
        target_type: "creature",
        amount: "all",
        distance: 10,
        radius: 1,
    },
    roll: {
        attack: "0",
        defense: "reflex",
        hit: [
            {
                type: "apply_damage",
                value: "1",
                target_label: "primary_target",
            },
        ],
    },
})