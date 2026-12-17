# Go Fish

Classic · Score ID 10 · Reviewed December 17, 2026

- **Owner** — Claude for Midnight Trench.
- **Catalog build** — [games/fishing.html](https://github.com/spitz-math/spitz-math.github.io/blob/ad546e07f7693dc950f91ac510a3f5f8d7f58df2/games/fishing.html)
- **Git blob** — `8fb7a225294f953b4d6d3d45e6087b782eab96e4`

## Current behavior and decisions

The catalog still points to the classic game. Midnight Trench is a separate candidate using the same score ID.

## Test evidence

[Quick checks for #432](https://github.com/spitz-math/spitz-math.github.io/actions/runs/49722601519/job/153169710669) on [e820b05c](https://github.com/spitz-math/spitz-math.github.io/commit/e820b05c2dca99a6f6d4ff097d3fc6e3f4cf086b) passed the [fishing adapter](../../tools/qa/adapters/fishing.js) baseline at Chromebook size. This run shows baseline coverage only.

### Separate test build

[Midnight Trench v17](https://github.com/spitz-math/spitz-math.github.io/pull/442) is the unlisted build at this snapshot. Its HTML SHA-256 is `06d29a572683da805b13f2719785c7e7ae7aea6267049832ec19b365c76c61c4`. [#444](https://github.com/spitz-math/spitz-math.github.io/pull/444) proposes v18. [#399](https://github.com/spitz-math/spitz-math.github.io/pull/399) is the separate release proposal. The [v17](https://github.com/spitz-math/spitz-math.github.io/actions/runs/50087675026) and [v18](https://github.com/spitz-math/spitz-math.github.io/actions/runs/50102906925) workflow runs skipped gameplay. Require evidence from the actual candidate before treating the reload fixes as verified.

## Open work

Verify which candidate is under review. Test an immediate reload after landing Old Midnight and the limit on replacement last casts.
