import type {PowerDefinition} from "core/types";
import {compile_power} from "core/compiler/compile_power";
import type {Power} from "core/virtual_machine/Power";

export const compile_powers = (powers: Array<PowerDefinition>): Array<Power> =>
    powers.map(compile_power)