---
name: create-power
description: >-
  Add a D&D 4e power to eljekua from a card screenshot or rules text. Use when
  the user says add a power, provides a power card image, or asks to implement
  an at-will/encounter/daily/class attack power.
---

# Create Power

Powers are IR data modules under `src/data/powers/`. A power file alone is not enough — it must be wired into the demo and staged in git.

## @workflow

1. **Find a template** — locate the closest existing power in `src/data/powers/<class>/` (same class, similar mechanics). Copy its structure.
2. **Create the file** — `src/data/powers/<class>/<snake_case_name>.ts`, export `export const power: PowerDefinition`. Map card text to IR fields (`type`, `targeting`, `roll`, `damage`, `effect`, `keywords`). Read `specs/` when the mechanic touches damage, triggers, or combat advantage.
3. **Wire `src/main.ts`** — import the power and add it to the matching demo character's `transform_ir_powers([...])` array (cleric powers → `maik`, fighter → `bob`). **Skipping this step leaves the power invisible in the running app.**
4. **Bundled tests** — when behavior is non-trivial, add a `tests` array on the `PowerDefinition` (see `blessing_of_law.ts`). Tests auto-run via `bundled_power_tests.spec.ts`; no separate test file.
5. Run `npm test -- --testPathPatterns=bundled_power_tests`.
6. Run `@checklist` from `eljekua-conventions` (includes mandatory `git add` for new files).

## @ir-mapping

| Card line | IR field |
|-----------|----------|
| Standard / Move / Minor / Opportunity | `type.action` |
| At-Will / Encounter / Daily | `type.cooldown` |
| Attack vs defense | `roll.attack` + `roll.defense` |
| Hit damage | `damage` + `roll.hit` (`APPLY_DAMAGE`, `value: "primary_damage"`) |
| Effect (separate from Hit) | top-level `effect` — runs even on miss unless card says otherwise |
| Keywords | `keywords` array |
| Duration phrases | `duration` on `APPLY_STATUS` — compare similar powers for `until_start_of_your_next_turn` vs `until_end_of_your_next_turn` |

## @reference

- Retaliation on enemy attack: `blessing_of_law.ts` (allies only) vs `blessing_of_light.ts` (owner or allies, radiant)
- Radiant typed damage: `lance_of_faith.ts` (`damage_types: ["radiant"]`)
- Status-on-hit for allies: `astral_seal.ts`