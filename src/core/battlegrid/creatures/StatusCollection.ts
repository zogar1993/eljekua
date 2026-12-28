import type {
    CreatureRule,
    CreatureRuleGainAttackBonus,
    CreatureRuleGainDamageRollBonus,
    CreatureRuleApplyDefenseModifier,
    CreatureRuleGainResistance,
    CreatureRuleGainVulnerability,
    CreatureRuleGrantCombatAdvantage,
    CreatureRuleTriggerInstructions,
    CreatureRuleRestrictTargeting,
    CreatureRuleSlowed,
    CreatureRuleMarked,
} from "core/battlegrid/creatures/creature_rule";
import type {Status} from "core/battlegrid/creatures/Creature";
import {remove_from_array_at_index} from "stdlib/array";

export type StatusRuleType = CreatureRule["type"];

type StatusByRuleType = {
    grant_combat_advantage: CreatureRuleGrantCombatAdvantage
    gain_resistance: CreatureRuleGainResistance
    gain_vulnerability: CreatureRuleGainVulnerability
    gain_attack_bonus: CreatureRuleGainAttackBonus
    gain_damage_roll_bonus: CreatureRuleGainDamageRollBonus
    apply_defense_modifier: CreatureRuleApplyDefenseModifier
    trigger_instructions: CreatureRuleTriggerInstructions
    slowed: CreatureRuleSlowed
    marked: CreatureRuleMarked
    restrict_targeting: CreatureRuleRestrictTargeting
}

export class StatusCollection {
    private readonly map = new Map<StatusRuleType, Array<Status>>();

    add(status: Status): void {
        const existing = this.map.get(status.rule.type);
        if (existing !== undefined)
            existing.push(status);
        else
            this.map.set(status.rule.type, [status]);
    }

    get<K extends StatusRuleType>(key: K): ReadonlyArray<Status & { rule: StatusByRuleType[K] }> {
        return (this.map.get(key) ?? []) as unknown as ReadonlyArray<Status & { rule: StatusByRuleType[K] }>;
    }

    has(key: StatusRuleType): boolean {
        return this.get(key).length > 0;
    }

    get length(): number {
        let count = 0;
        for (const statuses of this.map.values())
            count += statuses.length;
        return count;
    }

    remove(should_remove: (status: Status) => boolean): void {
        for (const [key, statuses] of this.map) {
            for (let i = statuses.length - 1; i >= 0; i--)
                if (should_remove(statuses[i]))
                    remove_from_array_at_index(statuses, i)

            if (statuses.length === 0)
                this.map.delete(key);
        }
    }

    *[Symbol.iterator](): IterableIterator<Status> {
        for (const statuses of this.map.values())
            for (const status of statuses)
                yield status;
    }
}