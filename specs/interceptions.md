# Interceptions

Optional powers that may run when another creature's action matches an interception hook. They are offered as options (plus Ignore); they do not run automatically.

Automatic **triggers** (creature-rule `trigger_instructions`, hit-pipeline prompts) are separate from this model.

## Timing and interception kind

| Kind | Allowed timing |
|------|----------------|
| `movement` | `interruption` only |
| `critical_hit` | `reaction` only |
| `on_being_hit` | `reaction` only |

Compiling a power whose interception pairs a kind with the wrong timing throws.

## Movement interruption

- Each walk step runs as: admit movement interceptions, then move one square, then continue the walk if the path is not finished.
- Fires before each step that would leave a square where a valid interception applies.
- When interceptions are offered, the walk pauses until every offered power is resolved or ignored; the walk then resumes from the interrupted square.

## Critical hit reaction

- Fires after the attacking power's other instructions resolve, including attack roll consequences.
- Runs only when at least one attack roll in the current `hit_status` is a critical hit.
- The activator is the attacking creature (`owner`).

## On being hit reaction

- Compiled into the attack hit loop as `admit_interceptions` (after automatic `on_being_hit` triggers, before that defender's hit instructions).
- Only the creature in `interception_owner_label` is checked for matching interception powers.
- The activator is the attacking creature (`owner` of the attack).

## Interception variables

While interception conditions are evaluated:

| Variable | Meaning |
|----------|---------|
| `trigger_activator` | The creature whose action opened the interception check |
| `trigger_owner` | The creature currently being tested for a matching interception power |

## Offering interceptions

- Each eligible creature is offered its matching interception powers as options, plus Ignore.
- Ignore declines only the current interruption; the same creature may be offered again on a later step of the same walk if it is still eligible.