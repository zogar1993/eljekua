import {create_battle_grid} from "core/battlegrid/BattleGrid";
import {create_initiative_order} from "core/initiative_order/InitiativeOrder";
import {create_settings} from "core/settings/Settings";
import {create_vm_state} from "core/virtual_machine/VMState";
import type {GameEvents} from "core/events/GameEvents";
import {create_creatures} from "core/creatures/Creatures";
import {create_available_interaction} from "core/game_state/available_interaction";
import type {Power} from "core/virtual_machine/Power";

export const create_game_state = ({
                                      game_events,
                                      battle_grid_size,
                                  }: {
    game_events: GameEvents
    battle_grid_size: { x: number, y: number }
}) => {
    const creatures = create_creatures()
    const battle_grid = create_battle_grid({size: battle_grid_size, creatures})
    const initiative_order = create_initiative_order({game_events})
    const settings = create_settings()
    const vm_state = create_vm_state({game_events})
    const available_interaction = create_available_interaction({game_events, vm_state})

    return {
        creatures,
        battle_grid,
        initiative_order,
        settings,
        vm_state,
        available_interaction,
        //TODO overrides is a bad idea, solve some other way
        power_runtime_overrides: new Map<number, Power>(),
    }
}

export type GameState = ReturnType<typeof create_game_state>
