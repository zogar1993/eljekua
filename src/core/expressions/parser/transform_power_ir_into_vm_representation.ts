import {assert_ast_does_not_contain_keywords} from "core/expressions/parser/assert_ast_does_not_contain_keywords";
import {to_ast} from "core/expressions/parser/to_ast";
import {
    IR_INSTRUCTION_TYPE,
    type IRInstruction,
    type IRInstructionApplyStatus,
    type IRInstructionSelectTarget,
    type IRCreatureTargetType,
    type IRPower
} from "core/types";
import {ATTRIBUTE_CODES} from "core/character_sheet/attributes";
import type {
    Instruction,
    InstructionApplyStatus,
    InstructionAttackRollParams,
    InstructionJumpIf,
    InstructionSelectTarget,
    InstructionSelectTargetCreature,
} from "core/virtual_machine/instructions/instructions";
import {INSTRUCTION_TYPE} from "core/virtual_machine/instructions/instructions";
import type {ActionType} from "core/battlegrid/creatures/ActionType";
import {ACTION_TYPE, TURN_ACTION_TYPES} from "core/battlegrid/creatures/ActionType";
import type {AstNode} from "core/expressions/parser/nodes/AstNode";
import type {AstNodeFunction} from "core/expressions/parser/nodes/AstNodeFunction";
import {
    assert,
    assert_is_included,
    assert_is_not_empty,
    assert_is_true, assert_is_type,
    assert_unreachable, to_json
} from "stdlib/assert";
import {FUNCTION_NAME} from "core/expressions/function_names";
import {ATTACK_ROLL_RESOLUTION_MODE, type AttackRollResolutionMode} from "core/settings/AttackRollResolutionMode"
import {SYSTEM_KEYWORD, SYSTEM_KEYWORDS} from "core/virtual_machine/expressions/AST_NODE";
import {HIT_STATUS} from "core/virtual_machine/expressions/constants/HitStatus";
import {transform_record_keys} from "stdlib/record";

const PRIMARY_TARGET_LABEL = "primary_target"
const PRIMARY_DAMAGE_LABEL = "primary_damage"
const HIT_STATUS_INDEX_LABEL = "hit_status_index"
const STATUS_RULE_VARIABLE_PREFIX = "#"
export const transform_power_ir_into_vm_representation = (power: IRPower): Power => {
    const attack_roll_params = power.roll ? create_attack_roll_params(power.roll) : null
    const instructions: Array<Instruction> = [
        ...(power.targeting ? [transform_select_target_ir(power.targeting, attack_roll_params)] : []),
        ...(power.type.attack && power.targeting ? [INSTRUCTION_TRIGGER_ON_ATTACK_CONSEQUENCE] : []),
        ...(power.damage ? transform_primary_damage(power.damage) : []),
        ...(power.roll ? transform_primary_roll(power.roll) : []),
        ...transform_instructions(power.effect)
    ]

    assert(!(TURN_ACTION_TYPES.includes(power.type.action) && power.targeting === undefined), () => `Power '${power.name}' does not have a targeting defined despite being a turn action`)

    assert(!(power.type.action === "opportunity" && power.trigger === undefined), () => `Power '${power.name}' does not have a trigger defined despite being an opportunity action`)

    if (power.trigger) {
        assert_is_included(power.type.action, TRIGGER_ACTION_TYPES)
        validate_trigger_ir(power)
    }

    const result: Power = {
        name: power.name,
        description: power.description,
        targeting: power.targeting ? transform_select_target_ir(power.targeting, attack_roll_params) : null,
        trigger: power.trigger ? transform_trigger(power.trigger) : null,
        type: {
            ...power.type,
            cooldown: power.type.cooldown ?? "at-will",
            attack: power.type.attack ?? false,
            traits: power.type.traits || []
        },
        instructions: instructions
    }

    return result
}
export type Power = {
    name: string
    description?: string
    type: {
        action: ActionType
        cooldown: "at-will" | "encounter" | "daily"
        attack: boolean
        traits: Array<"melee_basic_attack">
    }
    targeting: InstructionSelectTarget | null
    trigger: Trigger | null
    instructions: Array<Instruction>
}

export type Trigger = {
    type: TriggerTiming
    intercepts: Array<TriggerInterception>
    conditions: Array<AstNode>
}

export const TRIGGER_TIMING = {
    INTERRUPTION: "interruption",
    REACTION: "reaction",
} as const

export type TriggerTiming = typeof TRIGGER_TIMING[keyof typeof TRIGGER_TIMING]

export const TRIGGER_INTERCEPTION = {
    MOVEMENT: "movement",
    CRITICAL_HIT: "critical_hit",
} as const

export type TriggerInterception = typeof TRIGGER_INTERCEPTION[keyof typeof TRIGGER_INTERCEPTION]

const create_attack_roll_params = (roll: Required<IRPower>["roll"]): InstructionAttackRollParams => ({
    attack: to_ast(standardize_attack(roll.attack)),
    defense: roll.defense,
    defender_label: PRIMARY_TARGET_LABEL,
})

const transform_primary_roll = (roll: Required<IRPower>["roll"]): Array<Instruction> => {
    const attack_roll_params = create_attack_roll_params(roll)
    const before_attack_roll_consequences = transform_instructions(roll.before_consequences)
    const attack_roll_consequences = transform_attack_roll_consequences({
        defender_label: PRIMARY_TARGET_LABEL,
        hit: transform_instructions(roll.hit),
        miss: transform_instructions(roll.miss),
    })

    const hit_status_select: Instruction = {
        type: INSTRUCTION_TYPE.SELECT_ATTACK_HIT_STATUS,
        defender_label: PRIMARY_TARGET_LABEL,
    }
    const assess_hit_status: Instruction = {
        type: INSTRUCTION_TYPE.ASSESS_ATTACK_HIT_STATUS,
        ...attack_roll_params,
    }
    const rigged_d20_select: Instruction = {
        type: INSTRUCTION_TYPE.SELECT_ATTACK_D20_ROLL,
        ...attack_roll_params,
    }
    const d20_roll: Instruction = {
        type: INSTRUCTION_TYPE.ATTACK_D20_ROLL,
        ...attack_roll_params,
    }

    const jump_if_hit_status: InstructionJumpIf = {
        type: INSTRUCTION_TYPE.JUMP_IF,
        condition: is_attack_roll_resolution_mode(ATTACK_ROLL_RESOLUTION_MODE.HIT_STATUS),
        offset: 0,
    }
    const jump_if_rigged_roll: InstructionJumpIf = {
        type: INSTRUCTION_TYPE.JUMP_IF,
        condition: is_attack_roll_resolution_mode(ATTACK_ROLL_RESOLUTION_MODE.RIGGED_ROLL),
        offset: 0,
    }

    return [
        {...jump_if_hit_status, offset: 7},
        {...jump_if_rigged_roll, offset: 3},
        d20_roll,
        {type: INSTRUCTION_TYPE.JUMP, offset: 2},
        rigged_d20_select,
        assess_hit_status,
        {type: INSTRUCTION_TYPE.JUMP, offset: 2},
        hit_status_select,
        ...before_attack_roll_consequences,
        ...attack_roll_consequences,
        {
            type: INSTRUCTION_TYPE.TRIGGER_INTERVENTION,
            activator_label: SYSTEM_KEYWORD.OWNER,
            intercept: TRIGGER_INTERCEPTION.CRITICAL_HIT,
            timing: TRIGGER_TIMING.REACTION,
        },
    ]
}

const INSTRUCTION_TRIGGER_ON_ATTACK_CONSEQUENCE = {
    type: INSTRUCTION_TYPE.TRIGGER_ON_ATTACK_CONSEQUENCE,
}

const is_attack_roll_resolution_mode = (resolution: AttackRollResolutionMode): AstNodeFunction => ({
    type: "function",
    name: FUNCTION_NAME.ATTACK_ROLL_RESOLUTION_MODE_IS,
    parameters: [{type: "string", value: resolution}],
})

const standardize_attack = (text: string) =>
    ATTRIBUTE_CODES.reduce((text, attribute) => text.replaceAll(attribute, `$attr_mod_lvl(owner, "${attribute}")`), text)

const transform_instructions = (instructions: Array<IRInstruction> | undefined): Array<Instruction> => {
    if (instructions === undefined) return []
    return instructions.flatMap(transform_generic_instruction)
}

const transform_generic_instruction = (instruction: IRInstruction): Array<Instruction> => {
    switch (instruction.type) {
        case INSTRUCTION_TYPE.APPLY_DAMAGE: {
            const value = to_ast(instruction.value)
            return [{
                type: INSTRUCTION_TYPE.APPLY_DAMAGE,
                value,
                target_label: instruction.target_label,
                author_label: instruction.author_label ?? SYSTEM_KEYWORD.OWNER,
                damage_types: instruction.damage_types ?? [],
                half_damage: instruction.half_damage ?? false,
                is_damage_roll: instruction.is_damage_roll
                    ?? ast_references_keyword(value, PRIMARY_DAMAGE_LABEL),
            }]
        }
        case INSTRUCTION_TYPE.ADD_TEMPORARY_HIT_POINTS:
            return [{
                type: INSTRUCTION_TYPE.ADD_TEMPORARY_HIT_POINTS,
                value: to_ast(instruction.value),
                target_label: instruction.target_label,
            }]
        case INSTRUCTION_TYPE.RESTORE_HIT_POINTS:
            return [{
                type: INSTRUCTION_TYPE.RESTORE_HIT_POINTS,
                value: to_ast(instruction.value),
                target_label: instruction.target_label,
            }]
        case INSTRUCTION_TYPE.SELECT_TARGET:
            return [transform_select_target_ir(instruction)]
        case INSTRUCTION_TYPE.WALK:
            return transform_walk({
                target_label: instruction.target_label,
                destination_label: instruction.destination_label,
            })
        case INSTRUCTION_TYPE.SHIFT:
            return [{
                type: INSTRUCTION_TYPE.SHIFT,
                target_label: instruction.target_label,
                destination_label: instruction.destination_label
            }]
        case INSTRUCTION_TYPE.SWAP_PLACES:
            return [{
                type: INSTRUCTION_TYPE.SWAP_PLACES,
                creature_a_label: instruction.creature_a_label,
                creature_b_label: instruction.creature_b_label,
            }]
        case IR_INSTRUCTION_TYPE.CONDITION:
            return create_if_block({
                condition: to_ast(instruction.condition),
                instructions_if_true: transform_instructions(instruction.instructions_true),
                instructions_if_false: transform_instructions(instruction.instructions_false)
            })
        case INSTRUCTION_TYPE.OPTIONS:
            return [{
                type: INSTRUCTION_TYPE.OPTIONS,
                options: instruction.options.map(option => ({
                    text: option.text,
                    instructions: transform_instructions(option.instructions)
                }))
            }]
        case INSTRUCTION_TYPE.SAVE_VARIABLE:
            if ("power" in instruction)
                return [{
                    type: INSTRUCTION_TYPE.SAVE_VARIABLE,
                    label: instruction.label,
                    power: transform_power_ir_into_vm_representation(instruction.power),
                }]
            return [{
                type: INSTRUCTION_TYPE.SAVE_VARIABLE,
                label: instruction.label,
                value: to_ast(instruction.value),
            }]
        case INSTRUCTION_TYPE.SAVE_NUMBER_AS_RESOLVED:
            return [{
                type: INSTRUCTION_TYPE.SAVE_NUMBER_AS_RESOLVED,
                label: instruction.label,
                value: to_ast(instruction.value)
            }]
        case INSTRUCTION_TYPE.SET_HIT_STATUS:
            return [{
                type: INSTRUCTION_TYPE.SET_HIT_STATUS,
                target_label: instruction.target_label,
                status: instruction.status,
            }]
        case INSTRUCTION_TYPE.EXECUTE_POWER:
            return [{
                type: INSTRUCTION_TYPE.EXECUTE_POWER,
                power_label: instruction.power_label,
                initialization: instruction.initialization,
            }]
        case "push":
        case "pull": {
            const position_label = `${instruction.type}_position`
            return [
                {
                    type: INSTRUCTION_TYPE.SELECT_TARGET,
                    targeting_type: instruction.type,
                    distance: to_ast(instruction.amount),
                    anchor: to_ast("$position(owner)"),
                    defender: to_ast(instruction.target_label),
                    target_label: position_label
                },
                {
                    type: INSTRUCTION_TYPE.FORCE_MOVEMENT,
                    movement_type: instruction.type,
                    target: to_ast(instruction.target_label),
                    destination: to_ast(position_label)
                }
            ]
        }
        case INSTRUCTION_TYPE.APPLY_STATUS: {
            const variables = {...(instruction.variables ?? {})}
            if (instruction.status.type === "marked")
                variables[SYSTEM_KEYWORD.MARKER_CREATURE] = instruction.status.marker_creature

            return [{
                type: INSTRUCTION_TYPE.APPLY_STATUS,
                target: to_ast(instruction.target_label),
                duration: typeof instruction.duration === "string" ? [instruction.duration] : instruction.duration,
                variables: transform_record_keys(variables, status_rule_scope_key),
                conditions: transform_apply_status_conditions(instruction),
                status: transform_apply_status_ir(instruction.status),
            }]
        }
        case INSTRUCTION_TYPE.ADD_POWERS_AS_OPTIONS:
            return [{
                type: INSTRUCTION_TYPE.ADD_POWERS_AS_OPTIONS,
                cost: instruction.cost,
                filter: instruction.filter,
                creature: to_ast(instruction.creature)
            }]
        default:
            assert_unreachable(`instruction invalid ${JSON.stringify(instruction)}`)
    }
}

const transform_primary_damage = (damage: NonNullable<IRPower["damage"]>): Array<Instruction> => {
    if (typeof damage === "string") {
        return [{
            type: INSTRUCTION_TYPE.SAVE_VARIABLE,
            value: to_ast(damage),
            label: "primary_damage",
        }]
    }

    const lvl_1_block: Array<Instruction> = [{
        type: INSTRUCTION_TYPE.SAVE_VARIABLE,
        value: to_ast(damage.lvl_1),
        label: "primary_damage"
    }];

    const below_lvl_21_block = damage.lvl_11 ? create_if_block({
        condition: to_ast("$is_lower($level(owner),11)"),
        instructions_if_true: lvl_1_block,
        instructions_if_false: [
            {
                type: INSTRUCTION_TYPE.SAVE_VARIABLE,
                value: to_ast(damage.lvl_11),
                label: "primary_damage"
            }
        ],
    }) : lvl_1_block;

    return damage.lvl_21 ? create_if_block({
        condition: to_ast("$is_lower($level(owner),21)"),
        instructions_if_true: below_lvl_21_block,
        instructions_if_false: [
            {
                type: INSTRUCTION_TYPE.SAVE_VARIABLE,
                value: to_ast(damage.lvl_21),
                label: "primary_damage"
            }
        ],
    }) : below_lvl_21_block
}

const transform_trigger = (trigger: NonNullable<IRPower["trigger"]>): Trigger => {
    const conditions = trigger.conditions.map(x => to_ast(x))

    for (const condition of conditions)
        assert_ast_does_not_contain_keywords(condition, [SYSTEM_KEYWORD.OWNER])

    return {
        type: trigger.type,
        intercepts: trigger.intercepts,
        conditions
    }
}

const CREATURE_TARGET_CONDITION = {
    enemy: "$are_enemies(owner, filter_creature)",
    ally: "$is_ally(owner, filter_creature)",
    self: "$equals(owner, filter_creature)",
} as const

const parse_creature_target = (target_type: IRCreatureTargetType): InstructionSelectTargetCreature => {
    if (target_type === "creature")
        return {target_type: "creature", target_conditions: []}

    if (Array.isArray(target_type)) {
        assert_is_not_empty(target_type)
        if (target_type.length === 1)
            return parse_creature_target(target_type[0])

        return {
            target_type: "creature",
            target_conditions: [to_ast(`$or(${target_type.map(filter => CREATURE_TARGET_CONDITION[filter]).join(",")})`)],
        }
    }

    return {
        target_type: "creature",
        target_conditions: [to_ast(CREATURE_TARGET_CONDITION[target_type])],
    }
}

const parse_target = (target_type: IRCreatureTargetType | "terrain") =>
    target_type === "terrain"
        ? {target_type: "terrain" as const}
        : parse_creature_target(target_type)

const transform_select_target_ir = (
    props: Omit<IRInstructionSelectTarget, "type" | "target_label">,
    attack_roll: InstructionAttackRollParams | null = null,
): InstructionSelectTarget => {
    const ir = {
        type: INSTRUCTION_TYPE.SELECT_TARGET,
        target_label: PRIMARY_TARGET_LABEL,
        ...props
    } as IRInstructionSelectTarget

    if (ir.targeting_type === "area_burst")
        return {
            type: INSTRUCTION_TYPE.SELECT_TARGET,
            targeting_type: ir.targeting_type,
            ...parse_creature_target(ir.target_type),
            amount: ir.amount,
            target_label: ir.target_label,
            distance: to_ast(ir.distance),
            radius: ir.radius,
            attack_roll,
        }
    if (ir.targeting_type === "close_blast")
        return {
            type: INSTRUCTION_TYPE.SELECT_TARGET,
            targeting_type: ir.targeting_type,
            ...parse_creature_target(ir.target_type),
            amount: ir.amount,
            target_label: ir.target_label,
            size: to_ast(ir.size),
            attack_roll,
        }
    if (ir.targeting_type === "movement")
        return {
            type: INSTRUCTION_TYPE.SELECT_TARGET,
            targeting_type: ir.targeting_type,
            distance: to_ast(ir.distance),
            target_label: ir.target_label,
            destination_requirement: ir.destination_requirement ? to_ast(ir.destination_requirement) : null,
        }
    if (ir.targeting_type === "ranged") {
        const parsed = parse_target(ir.target_type)
        const extra_conditions = ir.conditions?.map(condition => to_ast(condition)) ?? []
        const target_conditions = parsed.target_type === "creature"
            ? [...parsed.target_conditions, ...extra_conditions]
            : undefined
        return {
            type: INSTRUCTION_TYPE.SELECT_TARGET,
            targeting_type: ir.targeting_type,
            ...parsed,
            ...(target_conditions ? {target_conditions} : {}),
            amount: ir.amount,
            target_label: ir.target_label,
            distance: to_ast(ir.distance),
            attack_roll,
        }
    }
    if (ir.targeting_type === "line_of_sight") {
        const parsed = parse_target(ir.target_type)
        const extra_conditions = ir.conditions?.map(condition => to_ast(condition)) ?? []
        const target_conditions = parsed.target_type === "creature"
            ? [...parsed.target_conditions, ...extra_conditions]
            : undefined
        return {
            type: INSTRUCTION_TYPE.SELECT_TARGET,
            targeting_type: ir.targeting_type,
            ...parsed,
            ...(target_conditions ? {target_conditions} : {}),
            amount: ir.amount,
            target_label: ir.target_label,
            attack_roll,
        }
    }
    if (ir.targeting_type === "adjacent" || ir.targeting_type === "melee_weapon") {
        const creature_target = parse_creature_target(ir.target_type)
        const extra_conditions = ir.conditions?.map(condition => to_ast(condition)) ?? []
        return {
            type: INSTRUCTION_TYPE.SELECT_TARGET,
            targeting_type: ir.targeting_type,
            ...creature_target,
            target_conditions: [...creature_target.target_conditions, ...extra_conditions],
            amount: ir.amount,
            target_label: ir.target_label,
            attack_roll,
        }
    }
    if (ir.targeting_type === "custom") {
        return {
            type: INSTRUCTION_TYPE.SELECT_TARGET,
            targeting_type: ir.targeting_type,
            targets: to_ast(ir.targets),
            ...parse_creature_target(ir.target_type),
            target_label: ir.target_label,
        }
    }
    assert_unreachable(`"${ir.targeting_type}" is not a valid "select_target" targeting_type`)
}

//TODO we may not need this anymore
const status_rule_scope_key = (key: string): string =>
    SYSTEM_KEYWORDS.has(key) ? key : `${STATUS_RULE_VARIABLE_PREFIX}${key}`

const status_rule_keyword_rename = status_rule_scope_key

const transform_apply_status_conditions = (ir: IRInstructionApplyStatus): InstructionApplyStatus["conditions"] => {
    const conditions = ir.conditions?.map(condition => to_ast(condition)) ?? []
    return conditions.map(condition => rename_ast_keywords(condition, status_rule_keyword_rename))
}

const transform_status_trigger_instructions = (instructions: Array<IRInstruction>): Array<Instruction> =>
    rename_instructions_ast_keywords(transform_instructions(instructions), status_rule_keyword_rename)

const rename_instructions_ast_keywords = (
    instructions: Array<Instruction>,
    rename: (keyword: string) => string,
): Array<Instruction> =>
    instructions.map(instruction => rename_instruction_ast_keywords(instruction, rename))

const rename_instruction_ast_keywords = (
    instruction: Instruction,
    rename: (keyword: string) => string,
): Instruction => {
    switch (instruction.type) {
        case INSTRUCTION_TYPE.APPLY_DAMAGE:
        case INSTRUCTION_TYPE.ADD_TEMPORARY_HIT_POINTS:
        case INSTRUCTION_TYPE.RESTORE_HIT_POINTS:
            return {...instruction, value: rename_ast_keywords(instruction.value, rename)}
        case INSTRUCTION_TYPE.SAVE_VARIABLE:
            return "value" in instruction
                ? {...instruction, value: rename_ast_keywords(instruction.value, rename)}
                : instruction
        case INSTRUCTION_TYPE.SAVE_NUMBER_AS_RESOLVED:
            return {...instruction, value: rename_ast_keywords(instruction.value, rename)}
        case INSTRUCTION_TYPE.JUMP_IF:
        case INSTRUCTION_TYPE.ASSERT:
            return {...instruction, condition: rename_ast_keywords(instruction.condition, rename)}
        case INSTRUCTION_TYPE.OPTIONS:
            return {
                ...instruction,
                options: instruction.options.map(option => ({
                    ...option,
                    condition: option.condition === undefined
                        ? undefined
                        : rename_ast_keywords(option.condition, rename),
                    instructions: rename_instructions_ast_keywords(option.instructions, rename),
                })),
            }
        case INSTRUCTION_TYPE.APPLY_STATUS:
            return {
                ...instruction,
                target: rename_ast_keywords(instruction.target, rename),
                conditions: instruction.conditions.map(condition => rename_ast_keywords(condition, rename)),
                status: rename_apply_status_effect_ast_keywords(instruction.status, rename),
            }
        default:
            return instruction
    }
}

const rename_apply_status_effect_ast_keywords = (
    status: InstructionApplyStatus["status"],
    rename: (keyword: string) => string,
): InstructionApplyStatus["status"] => {
    switch (status.type) {
        case "gain_resistance":
        case "gain_vulnerability":
        case "gain_attack_bonus":
        case "gain_damage_roll_bonus":
        case "apply_defense_modifier":
            return {...status, value: rename_ast_keywords(status.value, rename)}
        case "trigger_instructions":
            return {
                ...status,
                instructions: rename_instructions_ast_keywords(status.instructions, rename),
            }
        default:
            return status
    }
}

const transform_apply_status_ir = (status: IRInstructionApplyStatus["status"]): InstructionApplyStatus["status"] => {
    switch (status.type) {
        case "grant_combat_advantage":
            return {type: "grant_combat_advantage"}
        case "gain_resistance":
            return {
                type: "gain_resistance",
                against_damage_types: status.against_damage_types ? status.against_damage_types : null,
                value: to_ast(status.value),
            }
        case "gain_vulnerability":
            if (status.against_damage_types) assert_is_not_empty(status.against_damage_types)
            return {
                type: "gain_vulnerability",
                against_damage_types: status.against_damage_types ? status.against_damage_types : null,
                value: to_ast(status.value),
            }
        case "gain_attack_bonus":
            return {
                type: "gain_attack_bonus",
                value: to_ast(status.value),
            }
        case "gain_damage_roll_bonus":
            return {
                type: "gain_damage_roll_bonus",
                value: to_ast(status.value),
                consume_on_trigger: status.consume_on_trigger ?? false,
            }
        case "apply_defense_modifier":
            return {
                type: "apply_defense_modifier",
                defenses: status.defenses,
                value: to_ast(status.value),
            }
        case "trigger_instructions":
            return {
                type: "trigger_instructions",
                trigger: status.trigger,
                consume_on_trigger: status.consume_on_trigger ?? false,
                instructions: transform_status_trigger_instructions(status.instructions),
            }
        case "marked":
            return {type: "marked"}
        case "slowed":
            return {type: "slowed"}
        default:
            assert_unreachable(`${to_json(status)}" has not a valid "apply_status" type`)
    }
}

const TRIGGER_ACTION_TYPES = [ACTION_TYPE.IMMEDIATE, ACTION_TYPE.OPPORTUNITY, ACTION_TYPE.FREE_ATTACK] as Array<ActionType>

const validate_trigger_ir = (power: IRPower) => {
    const trigger = power.trigger
    if (trigger === undefined) return

    for (const intercept of trigger.intercepts) {
        switch (intercept) {
            case TRIGGER_INTERCEPTION.MOVEMENT:
                assert_is_type(trigger, TRIGGER_TIMING.INTERRUPTION)
                break
            case TRIGGER_INTERCEPTION.CRITICAL_HIT:
                assert_is_type(trigger, TRIGGER_TIMING.REACTION)
                break
        }
    }
}

const WALK_STEP_LOOP_BODY_LENGTH = 3

const transform_attack_roll_consequences = ({
                                                defender_label,
                                                hit,
                                                miss,
                                            }: {
    defender_label: string
    hit: Array<Instruction>
    miss: Array<Instruction>
}): Array<Instruction> => {
    const index_label = HIT_STATUS_INDEX_LABEL
    const hit_status_defenders = SYSTEM_KEYWORD.HIT_STATUS_DEFENDERS
    const hit_status_values = SYSTEM_KEYWORD.HIT_STATUS_VALUES

    const loop_body: Array<Instruction> = [
        {
            type: INSTRUCTION_TYPE.SAVE_VARIABLE,
            label: defender_label,
            value: to_ast(`$get_by_index(${hit_status_defenders}, ${index_label})`),
        },
        ...create_if_block({
            condition: to_ast(`$is_greater_or_equal($get_by_index(${hit_status_values}, ${index_label}), ${HIT_STATUS.HIT})`),
            instructions_if_true: [
                //TODO move this trigger on being hit after the hit and miss happened
                {type: INSTRUCTION_TYPE.TRIGGER_ON_BEING_HIT, defender_label},
                ...hit,
            ],
            instructions_if_false: [
                {type: INSTRUCTION_TYPE.RAISE_ATTACK_MISS, defender_label},
                ...miss,
            ],
        }),
        {
            type: INSTRUCTION_TYPE.SAVE_VARIABLE,
            label: index_label,
            value: to_ast(`$add(${index_label}, 1)`),
        },
    ]
    const loop_back_jump: Instruction = {
        type: INSTRUCTION_TYPE.JUMP,
        offset: -(loop_body.length + 2),
    }
    const loop_body_with_back_jump = [...loop_body, loop_back_jump]
    const loop_head: Array<Instruction> = [
        {
            type: INSTRUCTION_TYPE.JUMP_IF,
            condition: to_ast(`$is_lower(${index_label}, $count(${hit_status_defenders}))`),
            offset: 2,
        },
        {
            type: INSTRUCTION_TYPE.JUMP,
            offset: loop_body_with_back_jump.length + 1,
        },
    ]

    return [
        {
            type: INSTRUCTION_TYPE.SAVE_NUMBER_AS_RESOLVED,
            label: index_label,
            value: to_ast("0"),
        },
        ...loop_head,
        ...loop_body_with_back_jump,
    ]
}

const create_walk_index_label = (destination_label: string) => `${destination_label}_walk_index`

const transform_walk = ({target_label, destination_label}: {
    target_label: string,
    destination_label: string
}): Array<Instruction> => {
    const index_label = create_walk_index_label(destination_label)

    return [
        {
            type: INSTRUCTION_TYPE.SAVE_NUMBER_AS_RESOLVED,
            label: index_label,
            value: to_ast("1"),
        },
        {
            type: INSTRUCTION_TYPE.ASSERT,
            condition: to_ast(`$is_greater($count(${destination_label}), 1)`),
        },
        {
            type: INSTRUCTION_TYPE.TRIGGER_INTERVENTION,
            activator_label: target_label,
            intercept: TRIGGER_INTERCEPTION.MOVEMENT,
            timing: TRIGGER_TIMING.INTERRUPTION,
        },
        {
            type: INSTRUCTION_TYPE.WALK_STEP,
            target_label,
            destination_label,
            index_label,
        },
        {
            type: INSTRUCTION_TYPE.SAVE_VARIABLE,
            label: index_label,
            value: to_ast(`$add(${index_label}, 1)`),
        },
        {
            type: INSTRUCTION_TYPE.JUMP_IF,
            condition: to_ast(`$is_lower(${index_label}, $count(${destination_label}))`),
            offset: -WALK_STEP_LOOP_BODY_LENGTH,
        },
    ]
}

const create_if_block = ({
                             condition,
                             instructions_if_true,
                             instructions_if_false
                         }: {
    condition: AstNode,
    instructions_if_true: Array<Instruction>,
    instructions_if_false: Array<Instruction>
}): Array<Instruction> => {
    const has_instructions_if_true = instructions_if_true.length > 0
    const has_instructions_if_false = instructions_if_false.length > 0

    assert_is_true(has_instructions_if_true || has_instructions_if_false)

    if (!has_instructions_if_false) {
        return [
            {
                type: INSTRUCTION_TYPE.JUMP_IF,
                condition: create_not_ast(condition),
                offset: instructions_if_true.length + 1
            },
            ...instructions_if_true,
        ]
    }

    if (!has_instructions_if_true) {
        return [
            {
                type: INSTRUCTION_TYPE.JUMP_IF,
                condition: condition,
                offset: instructions_if_false.length + 1
            },
            ...instructions_if_false,
        ]
    }

    return [
        {
            type: INSTRUCTION_TYPE.JUMP_IF,
            condition: condition,
            offset: instructions_if_false.length + 2
        },
        ...instructions_if_false,
        {
            type: INSTRUCTION_TYPE.JUMP,
            offset: instructions_if_true.length + 1
        },
        ...instructions_if_true,
    ];
}

const create_not_ast = (operand: AstNode): AstNodeFunction => ({
    type: "function",
    name: FUNCTION_NAME.NOT,
    parameters: [operand]
})

const ast_references_keyword = (node: AstNode, keyword: string): boolean => {
    if (node.type === "keyword")
        return node.value === keyword

    if (node.type === "function")
        return node.parameters.some(parameter => ast_references_keyword(parameter, keyword))

    return false
}

const rename_ast_keywords = (node: AstNode, rename: (keyword: string) => string): AstNode => {
    switch (node.type) {
        case "keyword":
            return {type: "keyword", value: rename(node.value)}
        case "function":
            return {
                type: "function",
                name: node.name,
                parameters: node.parameters.map(parameter => rename_ast_keywords(parameter, rename)),
            }
        default:
            return node
    }
}
