# Hoop Buds

Classic · Score ID 22 · Reviewed December 17, 2026

- **Owner** — Assignment unconfirmed.
- **Catalog build** — [games/hoop_buds.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/hoop_buds.html)
- **Git blob** — `c917fc53c93676be8e5120aaa348365ac27bddf4`

## Current behavior and decisions

The catalog game plays to 21. Score ID 22 records points. Preserve the separate historical scoring format for ID 6.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710695) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [hoop_buds adapter](../../tools/qa/adapters/hoop_buds.js) baseline at Chromebook size. This run shows baseline coverage only.

## Open work

Keep evidence for the catalog game separate from any replacement build. Verify scoring compatibility before a change.
