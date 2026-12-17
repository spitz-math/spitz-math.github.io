# Fit Check

Classic · Score ID 20 · Reviewed December 17, 2026

- **Owner** — ChatGPT proposed for the rebuild, Claude for independent review. Confirm assignment before editing.
- **Catalog build** — [games/fit_check.html](https://github.com/spitz-math/spitz-math.github.io/blob/60328bb83a45b9e0d69cb4f8052011abd24be787/games/fit_check.html)
- **Git blob** — `e98d4d78795217a66858324e043bea074a79c8eb`

## Current behavior and decisions

The runway is the payoff for assembling an outfit.

The classic HTML contains the game logic and draws its art in code. Preserve this baseline. Historical helper scripts no longer reproduce the current page.

- Shared scripts at 60328bb8 include `kit.js` (70d41e13), `questions.js` (000a05b4) and `scorecode.js` (8f188939). Questions use prefix `fc`. The save key starts with `fit_check_v1` and includes the question set suffix.
- Preserve score ID 20 (points). Decide save compatibility and treatment of prior scores before release.
- Proposed review points are the visual prototype and design, first playable build and release candidate. For a separate test page, isolate saves, disable score generation and production logging, keep it off the hub and add its own QA mapping.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710784) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [fit_check adapter](../../tools/qa/adapters/fit_check.js) baseline at Chromebook size. This run shows baseline coverage only.

Claude reported a Chromebook-size baseline pass at 8e0cbe7 with two checks skipped. This covers Classic only.

## Open work

Check what outfit choices remain available after missed answers and whether players can still reach the runway.
