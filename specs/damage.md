# Damage

## Application

- When the target has temporary hit points, subtract those first; any remaining damage reduces current hit points. See **Temporary Hit Points**.
- Otherwise, damage is subtracted from the target's current hit points.

## Damage rolls

- The name is not literal: a damage roll need not involve rolling dice; it can be a fixed amount.
- A damage roll is the main source of damage from an attack power's damage expression—not every instance of damage dealt by that power.
- Damage rolls can be modified by statuses on the attacker (for example, damage bonuses), when those statuses' conditions are met.
- On a miss, a damage roll cannot damage a minion. Other damage dealt on a miss is not subject to this rule.

## Types

- Damage, resistance, and vulnerability may each have a type (e.g. fire, cold).
- Resistance without a type applies to all damage types and to damage without a type.
- Vulnerability without a type applies to all damage types and to damage without a type.

## Stacking (single damage type)

- Multiple resistances to the same type: use only the highest.
- Multiple vulnerabilities to the same type: use only the highest.
- Resistance and vulnerability to the same type: subtract the lower value from the higher; apply the remainder (resistance if resistance is higher, vulnerability if vulnerability is higher).

## Multiple damage types

When incoming damage has more than one type, evaluate modifiers per type, then apply the **least favorable** result for the defender (full damage, reduced damage, or increased damage).

Examples:

- Fire + cold damage; resistance to fire only → full damage (no modifier applies).
- Fire + cold damage; resistance to fire, vulnerability to cold → vulnerability applies.
- Fire + cold damage; vulnerability to both fire and cold → only the highest vulnerability applies.

## Half damage

When a power deals half damage:

- Apply resistances and vulnerabilities first.
- Then halve the resulting damage, rounding down.
