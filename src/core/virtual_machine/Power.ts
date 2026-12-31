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
    interception: Interception | null
    instructions: Array<Instruction>
}

export type Interception = {
    type: InterceptionTiming
    intercepts: Array<InterceptionKind>
    conditions: Array<AstNode>
}

export const INTERCEPTION_TIMING = {
    INTERRUPTION: "interruption",
    REACTION: "reaction",
} as const

export type InterceptionTiming = typeof INTERCEPTION_TIMING[keyof typeof INTERCEPTION_TIMING]

export const INTERCEPTION_KIND = {
    MOVEMENT: "movement",
    CRITICAL_HIT: "critical_hit",
    ON_BEING_HIT: "on_being_hit",
} as const

export type InterceptionKind = typeof INTERCEPTION_KIND[keyof typeof INTERCEPTION_KIND]