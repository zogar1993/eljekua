import {cast_boolean} from "core/game_state/GameQueries";
import type {GameQueries} from "core/game_state/GameQueries";
import type {Creature} from "core/battlegrid/creatures/Creature";
import {are_creatures_allied} from "core/battlegrid/creatures/are_creatures_allied";
import type {BattleGrid} from "core/battlegrid/BattleGrid";
import {get_flanker_positions} from "core/battlegrid/position/get_flanker_positions";
import {SYSTEM_KEYWORD} from "core/virtual_machine/expressions/AST_NODE";
import type {VMState} from "core/virtual_machine/VMState";

export const has_combat_advantage = ({attacker, defender, battle_grid, game_queries, vm_state}: {
    attacker: Creature,
    defender: Creature,
    battle_grid: BattleGrid,
    game_queries: GameQueries,
    vm_state: VMState,
}) => {
    if (is_flanking({attacker, defender, battle_grid})) return true

    vm_state.add_scoped_instruction_frame({instructions: [], variables: {}})
    vm_state.set_variable(SYSTEM_KEYWORD.ATTACKER, {type: "creatures", value: [attacker]})

    let result = false

    for (const {rule} of defender.statuses.get("grant_combat_advantage")) {
        vm_state.set_variables(rule.variables)

        const granted = rule.conditions.every(condition => cast_boolean(game_queries.evaluate(condition)))

        if (granted) {
            result = true
            break
        }
    }

    vm_state.pop_instruction_frame()

    return result
}

const is_flanking = ({attacker, defender, battle_grid}: {
    attacker: Creature,
    defender: Creature,
    battle_grid: BattleGrid,
}) => {
    if (are_creatures_allied(attacker, defender)) return false

    const positions = get_flanker_positions({
        attacker_position: attacker.data.position,
        defender_position: defender.data.position,
        battle_grid,
    })

    const occupied = positions.filter(position => battle_grid.is_terrain_occupied(position))
    const flank_partners = occupied.map(battle_grid.get_creature_by_position)

    return flank_partners.some(flank_partner => are_creatures_allied(attacker, flank_partner))
}