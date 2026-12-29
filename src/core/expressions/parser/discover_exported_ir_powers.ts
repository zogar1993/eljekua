import type {PowerDefinition} from "core/types";
import {AssertionError} from "stdlib/AssertionError";

export const is_ir_power = (value: unknown): value is PowerDefinition => {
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

export const is_monster = (value: unknown): value is { powers: Array<PowerDefinition> } => {
    if (typeof value !== "object" || value === null) return false

    const candidate = value as Record<string, unknown>

    if (typeof candidate.template !== "string") return false
    if (!Array.isArray(candidate.powers)) return false

    return candidate.powers.every(power => is_ir_power(power))
}

export const collect_ir_powers_from_exports = (module_exports: Record<string, unknown>): Array<PowerDefinition> => {
    const powers: Array<PowerDefinition> = []

    for (const value of Object.values(module_exports)) {
        if (is_ir_power(value))
            powers.push(value)
    }

    return powers
}

export const collect_ir_powers_from_monster_module_exports = (module_exports: Record<string, unknown>): Array<PowerDefinition> => {
    const powers: Array<PowerDefinition> = []

    for (const value of Object.values(module_exports)) {
        if (!is_monster(value)) continue

        for (const power of value.powers)
            powers.push(power)
    }

    return powers
}

export const assert_ir_powers_have_unique_names = (powers: Array<PowerDefinition>): void => {
    const seen = new Set<string>()

    for (const power of powers) {
        if (seen.has(power.name))
            throw new AssertionError(`Duplicate power name "${power.name}" discovered in bundled power test sources`)

        seen.add(power.name)
    }
}

export const collect_ir_powers_with_bundled_tests = (powers: Array<PowerDefinition>): Array<PowerDefinition> =>
    powers.filter(power => power.tests !== undefined && power.tests.length > 0)