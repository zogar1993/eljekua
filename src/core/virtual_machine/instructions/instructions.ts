import type {AstNode} from "core/expressions/parser/nodes/AstNode";
import type {
    InterceptionKind,
    InterceptionTiming,
} from "core/virtual_machine/Power";
import type {CreatureRuleTrigger} from "core/battlegrid/creatures/creature_rule";
import type {DefenseCode} from "core/character_sheet/get_creature_defense";
import type {StatusDurationValue} from "core/types";
import type {ActionType} from "core/battlegrid/creatures/ActionType";
import type {HitStatus} from "core/virtual_machine/expressions/constants/HitStatus";
export const INSTRUCTION_TYPE = {
    ATTACK_D20_ROLL: "attack_d20_roll",
    SELECT_ATTACK_D20_ROLL: "select_attack_d20_roll",
    ASSESS_ATTACK_HIT_STATUS: "assess_attack_hit_status",
    SELECT_ATTACK_HIT_STATUS: "select_attack_hit_status",
    RAISE_ATTACK_MISS: "raise_attack_miss",
    //TODO check if we can model triggers better, particularly those that are ad hoc, not the immediate or interrupts
    TRIGGER_ON_ATTACK_CONSEQUENCE: "trigger_on_attack_consequence",
    TRIGGER_ON_BEING_HIT: "trigger_on_being_hit",
    ADMIT_INTERCEPTIONS: "admit_interceptions",
    WALK_STEP: "walk_step",
    APPLY_DAMAGE: "apply_damage",
    ADD_TEMPORARY_HIT_POINTS: "add_temporary_hit_points",
    RESTORE_HIT_POINTS: "restore_hit_points",
    WALK: "walk",
    SHIFT: "shift",
    SWAP_PLACES: "swap_places",
    OPTIONS: "options",
    SAVE_VARIABLE: "save_variable",
    SAVE_NUMBER_AS_RESOLVED: "save_number_as_resolved",
    SET_HIT_STATUS: "set_hit_status",
    ADD_POWERS_AS_OPTIONS: "add_powers_as_options",
    EXECUTE_POWER: "execute_power",
    FORCE_MOVEMENT: "force_movement",
    APPLY_STATUS: "apply_status",
    SELECT_TARGET: "select_target",
    EXPEND_ACTION: "expend_action",
    EXPEND_POWER: "expend_power",
    END_TURN: "end_turn",
    ADD_CURRENT_TURN_BASE_OPTIONS: "add_current_turn_base_options",
    JUMP: "jump",
    JUMP_IF: "jump_if",
    ASSERT: "assert",
} as const

export type InstructionType = typeof INSTRUCTION_TYPE[keyof typeof INSTRUCTION_TYPE];

export const is_branching_instruction = (instruction: Instruction) =>
    ([INSTRUCTION_TYPE.JUMP, INSTRUCTION_TYPE.JUMP_IF] as Array<InstructionType>).includes(instruction.type)

export type InstructionAttackRollParams = {
    attack: AstNode
    defense: DefenseCode
    defender_label: string
}

export type InstructionAttackD20Roll = {
    type: typeof INSTRUCTION_TYPE.ATTACK_D20_ROLL
} & InstructionAttackRollParams

export type InstructionSelectAttackD20Roll = {
    type: typeof INSTRUCTION_TYPE.SELECT_ATTACK_D20_ROLL
} & InstructionAttackRollParams

export type InstructionAssessAttackHitStatus = {
    type: typeof INSTRUCTION_TYPE.ASSESS_ATTACK_HIT_STATUS
} & InstructionAttackRollParams

export type InstructionSelectAttackHitStatus = {
    type: typeof INSTRUCTION_TYPE.SELECT_ATTACK_HIT_STATUS
    defender_label: string
}

export type InstructionRaiseAttackMiss = {
    type: typeof INSTRUCTION_TYPE.RAISE_ATTACK_MISS
    defender_label: string
}

export type InstructionTriggerOnAttackConsequence = {
    type: typeof INSTRUCTION_TYPE.TRIGGER_ON_ATTACK_CONSEQUENCE
}

export type InstructionTriggerOnBeingHit = {
    type: typeof INSTRUCTION_TYPE.TRIGGER_ON_BEING_HIT
    defender_label: string
}

export type InstructionAdmitInterceptions = {
    type: typeof INSTRUCTION_TYPE.ADMIT_INTERCEPTIONS
    activator_label: string
    kind: InterceptionKind
    timing: InterceptionTiming
    //TODO this optional label is sketchy
    interception_owner_label?: string
}

export type InstructionWalkStep = {
    type: typeof INSTRUCTION_TYPE.WALK_STEP
    target_label: string
    destination_label: string
    index_label: string
}

export type InstructionJump = {
    type: typeof INSTRUCTION_TYPE.JUMP,
    offset: number,
}

export type InstructionJumpIf = {
    type: typeof INSTRUCTION_TYPE.JUMP_IF,
    condition: AstNode,
    offset: number,
}

export type InstructionAssert = {
    type: typeof INSTRUCTION_TYPE.ASSERT,
    condition: AstNode,
}

export type InstructionApplyDamage = {
    type: typeof INSTRUCTION_TYPE.APPLY_DAMAGE
    value: AstNode
    target_label: string
    author_label: string
    half_damage: boolean
    damage_types: Array<string>
    is_damage_roll: boolean
}

export type InstructionAddTemporaryHitPoints = {
    type: typeof INSTRUCTION_TYPE.ADD_TEMPORARY_HIT_POINTS
    target_label: string
    value: AstNode
}

export type InstructionRestoreHitPoints = {
    type: typeof INSTRUCTION_TYPE.RESTORE_HIT_POINTS
    target_label: string
    value: AstNode
}

export type InstructionMovement = {
    type: typeof INSTRUCTION_TYPE.WALK | typeof INSTRUCTION_TYPE.SHIFT
    target_label: string
    destination_label: string
}

export type InstructionSwapPlaces = {
    type: typeof INSTRUCTION_TYPE.SWAP_PLACES
    creature_a_label: string
    creature_b_label: string
}

export type InstructionOptions = {
    type: typeof INSTRUCTION_TYPE.OPTIONS,
    options: Array<InstructionOptionsItem>,
}

export type InstructionOptionsItem = { text: string, instructions: Array<Instruction>, condition?: AstNode }

export type InstructionSaveVariable = {
    type: typeof INSTRUCTION_TYPE.SAVE_VARIABLE,
    label: string,
} & (
    //TODO this is very cringe
    { value: AstNode } | { power_id: number }
)

export type InstructionSaveResolvedNumber = {
    type: typeof INSTRUCTION_TYPE.SAVE_NUMBER_AS_RESOLVED,
    value: AstNode,
    label: string
}

export type InstructionSetHitStatus = {
    type: typeof INSTRUCTION_TYPE.SET_HIT_STATUS,
    target_label: string,
    status: HitStatus,
}

export type InstructionAddPowers = {
    type: typeof INSTRUCTION_TYPE.ADD_POWERS_AS_OPTIONS,
    creature: AstNode,
    filter: "turn" | "melee_basic_attack",
    //TODO Why both add powers and execute powers have this?
    skip_action_expenditure: boolean,
}

export type InstructionExecutePower = {
    type: typeof INSTRUCTION_TYPE.EXECUTE_POWER,
    power_id: number
    initialization?: Array<{ from_label: string, to_label: string }>,
    skip_action_expenditure: boolean,
}

export type InstructionForceMovement = {
    type: typeof INSTRUCTION_TYPE.FORCE_MOVEMENT,
    movement_type: "push" | "pull" | "slide",
    target: AstNode,
    destination: AstNode
}

type InstructionApplyStatusEffect = {
    type: "grant_combat_advantage",
} | {
    type: "gain_resistance"
    value: AstNode
    against_damage_types: Array<string> | null
} | {
    type: "gain_vulnerability"
    value: AstNode
    against_damage_types: Array<string> | null
} | {
    type: "gain_attack_bonus"
    value: AstNode
} | {
    type: "gain_damage_roll_bonus"
    value: AstNode
    consume_on_trigger: boolean
} | {
    type: "apply_defense_modifier"
    value: AstNode
    defenses: Array<DefenseCode>
} | {
    type: "trigger_instructions"
    trigger: CreatureRuleTrigger
    consume_on_trigger: boolean
    instructions: Array<Instruction>
} | {
    type: "marked"
} | {
    type: "slowed"
}

export type InstructionApplyStatus = {
    type: typeof INSTRUCTION_TYPE.APPLY_STATUS,
    target: AstNode,
    duration: Array<StatusDurationValue>
    variables: Record<string, string>,
    conditions: Array<AstNode>,
    status: InstructionApplyStatusEffect
}

export type Instruction =
    // Turns
    InstructionEndTurn |
    // Character
    InstructionApplyDamage |
    InstructionAddTemporaryHitPoints |
    InstructionRestoreHitPoints |
    InstructionMovement |
    InstructionWalkStep |
    InstructionSwapPlaces |
    InstructionApplyStatus |
    InstructionForceMovement |
    InstructionExpendAction |
    InstructionExpendPower |
    // Input
    InstructionSelectTarget |
    InstructionAddCurrentTurnBaseOptions |
    InstructionOptions |
    // Inner
    InstructionAddPowers |
    InstructionExecutePower |
    InstructionSaveVariable |
    InstructionSaveResolvedNumber |
    InstructionSetHitStatus |
    // Branching
    InstructionJumpIf |
    InstructionJump |
    InstructionAssert |
    // Misc
    InstructionAttackD20Roll |
    InstructionSelectAttackD20Roll |
    InstructionAssessAttackHitStatus |
    InstructionSelectAttackHitStatus |
    InstructionRaiseAttackMiss |
    InstructionTriggerOnAttackConsequence |
    InstructionTriggerOnBeingHit |
    InstructionAdmitInterceptions


export type InstructionSelectTarget =
    InstructionSelectTargetRanged |
    InstructionSelectTargetLineOfSight |
    InstructionSelectTargetMelee |
    InstructionSelectTargetAreaBurst |
    InstructionSelectTargetCloseBlast |
    InstructionSelectTargetMovement |
    InstructionSelectTargetPush |
    InstructionSelectTargetPull |
    InstructionSelectTargetCustom

export type InstructionSelectTargetCreature = {
    target_type: "creature"
    target_conditions: Array<AstNode>
}

type InstructionSelectTargetTerrain = {
    target_type: "terrain"
}

type InstructionSelectTargetRanged = {
    type: typeof INSTRUCTION_TYPE.SELECT_TARGET,
    targeting_type: "ranged"
    terrain_prerequisite?: "unoccupied"
    amount: 1
    distance: AstNode
    target_label: string
    attack_roll: InstructionAttackRollParams | null
} & (InstructionSelectTargetCreature | InstructionSelectTargetTerrain)

type InstructionSelectTargetLineOfSight = {
    type: typeof INSTRUCTION_TYPE.SELECT_TARGET,
    targeting_type: "line_of_sight"
    amount: 1
    target_label: string
    attack_roll: InstructionAttackRollParams | null
} & (InstructionSelectTargetCreature | InstructionSelectTargetTerrain)

type InstructionSelectTargetMelee = {
    type: typeof INSTRUCTION_TYPE.SELECT_TARGET
    targeting_type: "adjacent" | "melee_weapon"
    amount: 1,
    target_label: string
    attack_roll: InstructionAttackRollParams | null
} & InstructionSelectTargetCreature

type InstructionSelectTargetAreaBurst = {
    type: typeof INSTRUCTION_TYPE.SELECT_TARGET,
    targeting_type: "area_burst"
    amount: "all"
    distance: AstNode
    radius: number
    target_label: string
    attack_roll: InstructionAttackRollParams | null
} & InstructionSelectTargetCreature

type InstructionSelectTargetCloseBlast = {
    type: typeof INSTRUCTION_TYPE.SELECT_TARGET,
    targeting_type: "close_blast"
    amount: "all"
    size: AstNode
    target_label: string
    attack_roll: InstructionAttackRollParams | null
} & InstructionSelectTargetCreature

export type InstructionSelectTargetMovement = {
    type: typeof INSTRUCTION_TYPE.SELECT_TARGET
    targeting_type: "movement"
    distance: AstNode
    target_label: string
    destination_requirement: AstNode | null
}

export type InstructionSelectTargetPush = {
    type: typeof INSTRUCTION_TYPE.SELECT_TARGET
    targeting_type: "push"
    distance: AstNode
    anchor: AstNode
    defender: AstNode
    target_label: string
}

export type InstructionSelectTargetPull = {
    type: typeof INSTRUCTION_TYPE.SELECT_TARGET
    targeting_type: "pull"
    distance: AstNode
    anchor: AstNode
    defender: AstNode
    target_label: string
}

type InstructionSelectTargetCustom = {
    type: typeof INSTRUCTION_TYPE.SELECT_TARGET
    targeting_type: "custom"
    targets: AstNode
    target_label: string
} & InstructionSelectTargetCreature

export type InstructionExpendAction = {
    type: typeof INSTRUCTION_TYPE.EXPEND_ACTION
    action_type: ActionType
}

export type InstructionExpendPower = {
    type: typeof INSTRUCTION_TYPE.EXPEND_POWER
    power_id: number
}

export type InstructionEndTurn = {
    type: typeof INSTRUCTION_TYPE.END_TURN
}

export type InstructionAddCurrentTurnBaseOptions = {
    type: typeof INSTRUCTION_TYPE.ADD_CURRENT_TURN_BASE_OPTIONS
}