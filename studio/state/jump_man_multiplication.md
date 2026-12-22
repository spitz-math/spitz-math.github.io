# Super Jump Man

Remake v50 · Score ID 31 · Reviewed December 22, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — `games/jump_man_multiplication.html`
- **Git blob** — `87c015f301f1c809c4e13c1294b37591cea54451` (December 22 fix PR)

## Current behavior and decisions

Double Jump comes first. The tower adds thorn walls as players climb.

December 22 fix: Play again on the same page starts with no heart protection. Before, the 12 seconds of protection after a lost heart stayed tied to the last climb's clock, so the next climb could lose no heart for minutes.

## Test evidence

The adapter now also checks Play again: hurt in one climb, play again, and a hit costs a heart in the new climb.

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710784) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [jump_man_multiplication adapter](../../tools/qa/adapters/jump_man_multiplication.js) baseline at Chromebook size. This run shows baseline coverage only.

## Open work

Measure the questions in a full climb before changing its pacing. Earlier versions asked too many.
