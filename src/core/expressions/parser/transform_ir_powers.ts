import type {IRPower} from "core/types";
import {
    transform_power_ir_into_vm_representation,
    type Power,
} from "core/expressions/parser/transform_power_ir_into_vm_representation";

export const transform_ir_powers = (powers: Array<IRPower>): Array<Power> =>
    powers.map(transform_power_ir_into_vm_representation)