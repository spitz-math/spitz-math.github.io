# Dash

Classic · Score ID 7 · Reviewed December 17, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — [games/dash.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/dash.html)
- **Git blob** — `d69fa2755d0a25e100ee5b8bcaea1ab203319938`

## Current behavior and decisions

The core action is jumping spikes.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710784) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [dash adapter](../../tools/qa/adapters/dash.js) baseline at Chromebook size. This run shows baseline coverage only.

## Open work

Before a rebuild, measure how long a player can keep moving after missing every question.
