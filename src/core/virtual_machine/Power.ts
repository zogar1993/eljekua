import type {ActionType} from "core/battlegrid/creatures/ActionType";
import type {AstNode} from "core/expressions/parser/nodes/AstNode";
import type {Instruction, InstructionSelectTarget} from "core/virtual_machine/instructions/instructions";

export type Power = {
    //TODO P0 Probably able to remove the id from the power as it is redundant with the index
    id: number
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