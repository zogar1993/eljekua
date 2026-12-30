import type {Power} from "core/virtual_machine/Power";
import {assert_is_not_undefined} from "stdlib/assert";

export const create_power_registry = () => {
    const powers: Array<Power> = []

    const register = (power: Omit<Power, "id">): Power => {
        const id = powers.length
        const entry: Power = {...power, id}
        powers.push(entry)
        return entry
    }

    const get = (power_id: number): Power => {
        const power = powers[power_id]
        assert_is_not_undefined(power)
        return power
    }

    return {register, get}
}

//TODO P0 lol, this is a singleton with extra steps
export const power_registry = create_power_registry()