# Close blast

A close blast fills an **N×N** square area that is adjacent to an **origin square** in the attacker's space. The origin is **not** part of the blast. Targets must be in the blast and have **line of effect** from the origin.

## Targeting IR

```ts
{
    targeting_type: "close_blast",
    target_type: "creature",
    amount: "all",
    size: 5, // "Close blast 5"
}
```

## Placement

Given an origin square `O` and a `target_hint` square `T` (a square the player clicked inside the desired blast):

1. The blast extends from `O` toward `T`.
2. If `T.x > O.x`, the blast sits east of `O`; if `T.x < O.x`, west; if equal, centered on `O.x`.
3. Same rule on the y axis.
4. The resulting N×N block must be edge-adjacent to `O` and must not contain `O`.

When several origins in the attacker's footprint produce a valid blast that contains `T`, pick the origin closest to `T`.

## Player selection

Close blasts reuse `select_area`. Clickable squares are every square that can belong to any valid blast from any origin in the attacker's space. Hovering or clicking a square previews or confirms the blast resolved from that square as `target_hint`.

## Line of effect

Creatures in the blast are targeted only when line of effect can be traced from the origin square to the creature's square (`LINE_TYPE.EFFECT`).