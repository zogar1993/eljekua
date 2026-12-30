import {power_registry} from "core/compiler/power_registry";
import type {Power} from "core/virtual_machine/Power";
import type {GameState} from "core/game_state/GameState";

//TODO P0 this will not be needed once we remove overrides
export const resolve_power = ({game_state, power_id}: { game_state: GameState, power_id: number }): Power =>
    game_state.power_runtime_overrides.get(power_id) ?? power_registry.get(power_id)