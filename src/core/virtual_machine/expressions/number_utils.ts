import type {Expr, ExprNumber, ExprNumberResolved, ExprNumberUnresolved} from "core/virtual_machine/expressions/types";
import {roll_d} from "core/randomness/dice";
import {assert_is_not_empty} from "stdlib/assert";

export const number_resolved = (number: number): ExprNumberResolved => ({
    type: "number_resolved",
    value: number,
    params: [],
    description: String(number)
})

export const add_numbers_resolved = (numbers: Array<ExprNumberResolved>): ExprNumberResolved => ({
    type: "number_resolved",
    value: numbers.reduce((accum, num) => accum + num.value, 0),
    params: numbers,
    description: "+"
})

export const multiply_numbers_resolved = (numbers: Array<ExprNumberResolved>): ExprNumberResolved => ({
    type: "number_resolved",
    value: numbers.reduce((accum, num) => accum * num.value, 1),
    params: numbers,
    description: "*"
})

export const subtract_numbers_resolved = (a: ExprNumberResolved, b: ExprNumberResolved): ExprNumberResolved => ({
    type: "number_resolved",
    value: a.value - b.value,
    params: [a, b],
    description: "-"
})

export const negate_number_resolved = (a: ExprNumberResolved): ExprNumberResolved => ({
    type: "number_resolved",
    value: a.value * -1,
    params: [a],
    description: "negate"
})

export const max_number_resolved = (numbers: Array<ExprNumberResolved>): ExprNumberResolved => {
    assert_is_not_empty(numbers)
    if (numbers.length === 1) return numbers[0]
    return {
        type: "number_resolved",
        value: Math.max(...numbers.map(n => n.value)),
        params: [...numbers],
        description: "max"
    }
}

export const min_number_resolved = (numbers: Array<ExprNumberResolved>): ExprNumberResolved => {
    assert_is_not_empty(numbers)
    if (numbers.length === 1) return numbers[0]
    return {
        type: "number_resolved",
        value: Math.min(...numbers.map(n => n.value)),
        params: [...numbers],
        description: "min"
    }
}

export const add_numbers = (numbers: Array<ExprNumber>): ExprNumberUnresolved => ({
    type: "number_unresolved",
    min: numbers.reduce((accum, num) => (is_number_resolved(num) ? num.value : num.min) + accum, 0),
    max: numbers.reduce((accum, num) => (is_number_resolved(num) ? num.value : num.max) + accum, 0),
    params: numbers,
    description: "+"
})

export const multiply_numbers = (numbers: Array<ExprNumber>): ExprNumberUnresolved => ({
    type: "number_unresolved",
    min: numbers.reduce((accum, num) => (is_number_resolved(num) ? num.value : num.min) * accum, 1),
    max: numbers.reduce((accum, num) => (is_number_resolved(num) ? num.value : num.max) * accum, 1),
    params: numbers,
    description: "*"
})

export const is_number_resolved = (value: Expr): value is ExprNumberResolved =>
    value.type === "number_resolved"

export const is_number_unresolved = (value: Expr): value is ExprNumberUnresolved =>
    value.type === "number_unresolved"

export const is_number = (value: Expr): value is ExprNumber =>
    is_number_resolved(value) || is_number_unresolved(value)

export const resolve_number = (number: ExprNumber): ExprNumberResolved => {
    if (is_number_resolved(number)) return number
    if (number.params === undefined)
        return roll_d(number.max) //TODO P4 this is to be enhanced when randomness apart from dice is added
    const resolved_parts = number.params.map(part => is_number(part) ? resolve_number(part) : part)
    const is_product = number.description === "*"
    return {
        type: "number_resolved",
        value: resolved_parts.reduce(
            (result, part) => is_number(part) ? (is_product ? part.value * result : part.value + result) : result,
            is_product ? 1 : 0,
        ),
        description: number.description,
        params: resolved_parts
    }
}

