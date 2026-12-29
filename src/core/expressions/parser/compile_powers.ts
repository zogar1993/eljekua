import type {PowerDefinition} from "core/types";
import {
    compile_power,
    type Power,
} from "core/expressions/parser/compile_power";

export const compile_powers = (powers: Array<PowerDefinition>): Array<Power> =>
    powers.map(compile_power)