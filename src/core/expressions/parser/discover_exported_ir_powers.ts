import type {IRPower} from "core/types";
import {AssertionError} from "stdlib/AssertionError";

export const is_ir_power = (value: unknown): value is IRPower => {
    if (typeof value !== "object" || value === null) return false

    const candidate = value as Record<string, unknown>

    if (typeof candidate.name !== "string") return false
    if (typeof candidate.type !== "object" || candidate.type === null) return false

    const type = candidate.type as Record<string, unknown>
    if (typeof type.action !== "string") return false

    // Transformed VM powers always carry instructions at the top level.
    if ("instructions" in candidate) return false

    return true
}

export const collect_ir_powers_from_exports = (module_exports: Record<string, unknown>): Array<IRPower> => {
    const powers: Array<IRPower> = []

    for (const value of Object.values(module_exports)) {
        if (is_ir_power(value))
            powers.push(value)
    }

    return powers
}

export const assert_ir_powers_have_unique_names = (powers: Array<IRPower>): void => {
    const seen = new Set<string>()

    for (const power of powers) {
        if (seen.has(power.name))
            throw new AssertionError(`Duplicate power name "${power.name}" discovered under src/data/powers`)

        seen.add(power.name)
    }
}

export const collect_ir_powers_with_bundled_tests = (powers: Array<IRPower>): Array<IRPower> =>
    powers.filter(power => power.tests !== undefined && power.tests.length > 0)