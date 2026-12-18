# Rook & Ruin

Remake v84 · Score ID 26 · Reviewed December 17, 2026

- **Owner** — Unassigned. Ask Kody before editing.
- **Catalog build** — [games/rook_and_ruin.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/rook_and_ruin.html)
- **Git blob** — `34cc1f3ce86e681453347a8d5e8c14c274618a8f`

## Current behavior and decisions

This longer run lasts about 12–15 minutes. The dodge roll is the core skill, and the Last Stand gives the run a planned finish.

**Set aside** — A second floor and end-screen challenge goals are deferred.

**Fonts (maintenance pass, 2026-12-18)** — Pixelify Sans and Lexend are self-hosted from fonts/pixelifysans-lexend-a76dd4.css, using the variable files already in fonts/files. Both are under the SIL Open Font License 1.1, which allows self-hosting. The page no longer calls fonts.googleapis.com.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710812) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [rook_and_ruin adapter](../../tools/qa/adapters/rook_and_ruin.js) baseline at Chromebook size. The log shows 3 passing checks for this target, including the baseline.

## Open work

Wait for classroom feedback before adjusting scoring or the dodge roll.
