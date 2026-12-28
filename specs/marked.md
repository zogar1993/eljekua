# Marked

A creature with the marked condition is distracted by a **marker creature**. The penalty applies to the **marked creature** when it makes attack rolls, not to others attacking it.

## Attack roll penalty

- While marked, the marked creature takes a **−2 penalty** to its attack roll total for an attack whose targets do **not** include the marking creature.
- The penalty does **not** apply when the marking creature is among the targets of that attack (for example a single-target attack against the marker, or an area attack whose targets include the marker and other creatures).

## Only one mark

- A creature can be subject to only one mark at a time.
- Applying a new marked status to a creature **replaces** any marked status it already has.

## Marking creature

- The marking creature is stored on the marked status (variable `marker_creature`).

## When the mark ends

- The mark ends when its **duration** expires.
- The mark ends immediately when the **marking creature** dies or falls unconscious.

## Instruction: apply status (marked)

- **target** — variable label bound to one or more creatures (the creatures that become marked).
- **duration** — when the marked condition ends.
- **variables.marker_creature** — label bound to the marking creature when the status is applied.
- **status.type** — `marked` (no additional fields).

### Normal behavior

- Remove any existing marked status on each target, then add a marked status with the marking creature from **variables.marker_creature**.
- While the status lasts, apply **Attack roll penalty** using that marking creature.

### Edge cases

- Replacing a mark does not extend duration of the previous mark; only the new status and duration apply.
- A marked creature that attacks with no valid targets does not apply the penalty (no attack roll is assessed).