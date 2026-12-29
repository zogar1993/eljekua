import type {DefenseCode} from "core/character_sheet/get_creature_defense";
import type {CreatureRuleTrigger} from "core/battlegrid/creatures/creature_rule";
import type {StatusRuleType} from "core/battlegrid/creatures/StatusCollection";
import type {ActionType} from "core/battlegrid/creatures/ActionType";
import type {Position, PositionFootprintOne} from "core/battlegrid/Position";
import type {Size} from "core/battlegrid/creatures/SIZES";
import type {HitStatus} from "core/virtual_machine/expressions/constants/HitStatus";
import type {InteractionType} from "core/interactions/Interactions";
import type {AttackRollResolutionMode} from "core/settings/AttackRollResolutionMode";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import {
    TriggerInterception,
    TriggerTiming
} from "core/expressions/parser/transform_power_ir_into_vm_representation";

export const IR_INSTRUCTION_TYPE = {
    CONDITION: "condition",
} as const

export type PowerDamageDefinition =
    | string
    | {
        lvl_1: string,
        lvl_11?: string,
        lvl_21?: string
    }

export type PowerDefinition = {
    name: string
    class?: string
    level?: number
    description?: string
    keywords?: Array<"Arcane" | "Cold" | "Divine" | "Evocation" | "Fear" | "Healing" | "Implement" | "Invigorating" | "Martial" | "Radiant" | "Shadow" | "Weapon">
    type: {
        action: ActionType
        cooldown?: "at-will" | "encounter" | "daily"
        attack?: boolean
        traits?: Array<"melee_basic_attack">
    }
    prerequisites?: Array<string>,
    damage?: PowerDamageDefinition
    targeting?: Targeting,
    trigger?: IRTrigger,
    roll?: {
        attack: string
        defense: DefenseCode
        before_consequences?: Array<IRInstruction>
        hit: Array<IRInstruction>
        miss?: Array<IRInstruction>
    }
    effect?: Array<IRInstruction>
    tests?: Array<PowerDefinitionTest>
}

export type PowerDefinitionTestCreature = {
    name: string
    role?: "owner"
    position: Position
    team?: number | null
    size?: Size
    level?: number
    speed?: number
    hp_current?: number
    hp_max?: number
    template?: string | null
    include_basic_attacks?: boolean
    archetypes?: Array<string>
}

export type PowerDefinitionTestStep =
    | { step: "start_battle" }
    | { step: "set_turn", creature: string }
    | { step: "select_option", creature: string, option: string }
    | { step: "select_target", creature: string, target: string }
    | { step: "select_hit", creature: string, target: string, hit_status: HitStatus }
    | { step: "select_path", creature: string, path: Array<Position> }
    | { step: "select_area", creature: string, center: PositionFootprintOne }
    | { step: "grant_actions", creature: string, actions: Array<ActionType> }

export type PowerDefinitionTestAssertion =
    | { assert: "position", creature: string, at: Position }
    | { assert: "hp", creature: string, hp_current: number }
    | { assert: "hp_at_least", creature: string, hp_current: number }
    | { assert: "temporary_hit_points", creature: string, value: number }
    | { assert: "creature_can_be_targeted", creature: string, value: boolean }
    | { assert: "defense_against", defender: string, attacker: string, defense: DefenseCode, value: number }
    | { assert: "has_combat_advantage", attacker: string, defender: string, value: boolean }
    | { assert: "status_count", creature: string, rule_type: StatusRuleType, count: number, trigger?: CreatureRuleTrigger }
    | { assert: "marked_by", creature: string, marker_creature: string }
    | { assert: "options_include", options: Array<string> }
    | { assert: "options_exclude", options: Array<string> }
    | { assert: "interaction", type: InteractionType }
    | { assert: "can_select_option", option: string }

export type PowerDefinitionTest = {
    name: string
    battle_grid_size?: { x: number, y: number }
    attack_roll_resolution?: AttackRollResolutionMode
    creatures: Array<PowerDefinitionTestCreature>
    steps: Array<PowerDefinitionTestStep>
    assertions: Array<PowerDefinitionTestAssertion>
}

type Targeting =
    Omit<IRInstructionSelectTargetMelee, "type" | "target_label"> |
    Omit<IRInstructionSelectTargetMovement, "type" | "target_label"> |
    Omit<IRInstructionSelectTargetAreaBurst, "type" | "target_label"> |
    Omit<IRInstructionSelectTargetCloseBlast, "type" | "target_label"> |
    Omit<IRInstructionSelectTargetRanged, "type" | "target_label"> |
    Omit<IRInstructionSelectTargetLineOfSight, "type" | "target_label"> |
    Omit<IRInstructionSelectTargetCustom, "type" | "target_label">

export type IRInstruction =
    {
        type: typeof INSTRUCTION_TYPE.APPLY_DAMAGE
        value: string
        target_label: string
        author_label?: string
        half_damage?: boolean
        damage_types?: Array<string>
        is_damage_roll?: boolean
    } |
    {
        type: typeof INSTRUCTION_TYPE.ADD_TEMPORARY_HIT_POINTS
        value: string
        target_label: string
    } | {
        type: typeof INSTRUCTION_TYPE.RESTORE_HIT_POINTS
        value: string
        target_label: string
    } |
    IRInstructionSelectTarget |
    {
        type: typeof INSTRUCTION_TYPE.WALK | typeof INSTRUCTION_TYPE.SHIFT,
        target_label: "owner",
        destination_label: string
    } | {
        type: typeof INSTRUCTION_TYPE.SWAP_PLACES,
        creature_a_label: string,
        creature_b_label: string,
    } | {
    type: typeof IR_INSTRUCTION_TYPE.CONDITION,
    condition: string,
    instructions_true: Array<IRInstruction>
    instructions_false?: Array<IRInstruction>
} | {
    type: typeof INSTRUCTION_TYPE.OPTIONS,
    options: Array<{ text: string, instructions: Array<IRInstruction> }>
} | ({
    type: typeof INSTRUCTION_TYPE.SAVE_VARIABLE,
    label: string,
} & (
    { value: string } | { power: PowerDefinition }
)) | {
    type: "push",
    amount: number | string,
    target_label: string
} | {
    type: "pull",
    amount: number | string,
    target_label: string
} | {
    type: typeof INSTRUCTION_TYPE.EXECUTE_POWER,
    power_label: string,
    initialization?: Array<{ from_label: string, to_label: string }>,
} | {
    type: typeof INSTRUCTION_TYPE.SAVE_NUMBER_AS_RESOLVED
    value: string
    label: string
} | {
    type: typeof INSTRUCTION_TYPE.SET_HIT_STATUS
    target_label: string
    status: HitStatus
} | IRInstructionApplyStatus
 | {
    type: typeof INSTRUCTION_TYPE.ADD_POWERS_AS_OPTIONS
    creature: string,
    cost: "normal" | "opportunity" | "free_attack",
    filter: "turn" | "melee_basic_attack"
 }

export type IRApplyStatusEffect = {
    type: "grant_combat_advantage",
} | {
    type: "gain_resistance"
    value: number | string
    against_damage_types?: Array<string>,
} | {
    type: "gain_vulnerability"
    value: number | string
    against_damage_types?: Array<string>,
} | {
    type: "gain_attack_bonus"
    value: number | string
} | {
    type: "gain_damage_roll_bonus"
    value: number | string
    consume_on_trigger?: boolean
} | {
    type: "apply_defense_modifier"
    value: number | string
    defenses: Array<DefenseCode>
} | {
    type: "trigger_instructions"
    trigger: CreatureRuleTrigger
    consume_on_trigger?: boolean
    instructions: Array<IRInstruction>
} | {
    type: "marked"
    marker_creature: string
} | {
    type: "slowed"
}

export type IRInstructionApplyStatus = {
    type: typeof INSTRUCTION_TYPE.APPLY_STATUS,
    target_label: string,
    duration: IRStatusDuration
    variables?: Record<string, string>,
    conditions?: Array<string>,
    status: IRApplyStatusEffect
}

enum StatusDurationEnum {
    "until_start_of_your_next_turn",
    "until_end_of_your_next_turn",
    "until_start_of_next_turn",
    "until_your_next_attack_roll_against_target",
    "until_end_of_encounter",
}

export type StatusDurationValue = keyof typeof StatusDurationEnum

type IRStatusDuration = StatusDurationValue | Array<StatusDurationValue>

export type IRCreatureTargetFilter = "enemy" | "creature" | "ally" | "self"
export type IRCreatureTargetType = IRCreatureTargetFilter | Array<"enemy" | "ally" | "self">

export type IRInstructionSelectTarget =
    { type: typeof INSTRUCTION_TYPE.SELECT_TARGET, target_label: string } &
    (IRInstructionSelectTargetMelee |
        IRInstructionSelectTargetMovement |
        IRInstructionSelectTargetRanged |
        IRInstructionSelectTargetLineOfSight |
        IRInstructionSelectTargetAreaBurst |
        IRInstructionSelectTargetCloseBlast |
        IRInstructionSelectTargetCustom)

type IRInstructionSelectTargetMelee = {
    targeting_type: "adjacent" | "melee_weapon"
    target_type: IRCreatureTargetType
    amount: 1,
    conditions?: Array<string>
}

type IRInstructionSelectTargetMovement = {
    targeting_type: "movement"
    distance: string | number
    destination_requirement?: string
}

type IRInstructionSelectTargetRanged = {
    targeting_type: "ranged"
    target_type: "terrain" | IRCreatureTargetType
    terrain_prerequisite?: "unoccupied"
    amount: 1
    distance: string | number
    conditions?: Array<string>
}

type IRInstructionSelectTargetLineOfSight = {
    targeting_type: "line_of_sight"
    target_type: "terrain" | IRCreatureTargetType
    amount: 1
    conditions?: Array<string>
}

type IRInstructionSelectTargetAreaBurst = {
    targeting_type: "area_burst"
    target_type: "creature"
    amount: "all"
    distance: number
    radius: number
}

type IRInstructionSelectTargetCloseBlast = {
    targeting_type: "close_blast"
    target_type: "creature"
    amount: "all"
    size: number
}

type IRInstructionSelectTargetCustom = {
    targeting_type: "custom"
    targets: string
    target_type: IRCreatureTargetType
}

type IRTrigger = {
    type: TriggerTiming
    intercepts: Array<TriggerInterception>
    conditions: Array<string>
}

export type IRCreatureRuleRestrictTargeting = {
    type: "restrict_targeting"
    targetable_when: string
}

export type IRCreatureRuleGainResistance = {
    type: "gain_resistance"
    value: string
    against_damage_types: Array<string> | null
}

export type IRCreatureRuleGainAttackBonus = {
    type: "gain_attack_bonus"
    value: number | string
    conditions?: Array<string>
    name?: string
}

export type IRCreatureRule =
    IRCreatureRuleGainResistance |
    IRCreatureRuleGainAttackBonus |
    IRCreatureRuleRestrictTargeting
