import type {Creature} from "core/battlegrid/creatures/Creature";
import type {Position} from "core/battlegrid/Position";
export type Expr =
    ExprNumber
    | ExprString
    | ExprBoolean
    | ExprCreatures
    | ExprPositions
    | ExprNumbers
    | ExprPowerId
    | ExprAttackD20Rolls

export type ExprNumber = ExprNumberUnresolved | ExprNumberResolved

export type ExprNumberUnresolved = {
    type: "number_unresolved"
    min: number
    max: number
    description: string
    params?: Array<Expr>
}

export type ExprNumberResolved = {
    type: "number_resolved"
    value: number
    description: string
    params?: Array<Expr>
}

export type ExprString = {
    type: "string",
    value: string
}

export type ExprCreatures = {
    type: "creatures"
    value: ReadonlyArray<Creature>
}

export type ExprBoolean = {
    type: "boolean"
    value: boolean
    description?: string
    params?: Array<Expr>
}

export type ExprPositions = {
    type: "positions"
    value: Array<Position>
    params?: Array<Expr>
}

export type ExprNumbers = {
    type: "numbers"
    value: Array<ExprNumberResolved>
}

export type ExprPowerId = {
    type: "power_id"
    value: number
}

type ExprAttackD20Rolls = {
    type: "attack_d20_rolls"
    value: Map<Creature, number>
}
