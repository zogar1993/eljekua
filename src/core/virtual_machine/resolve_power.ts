import {power_registry} from "core/compiler/power_registry";
import type {Power} from "core/virtual_machine/Power";

//TODO P0 this will not be needed once we remove overrides
export const resolve_power = ({power_id}: { power_id: number }): Power =>
    power_registry.get(power_id)