# Arcade game records

Open the game’s record before editing. Each catalog ID names one permanent record. This index is checked against [main at dc361efc](https://github.com/spitz-math/spitz-math.github.io/tree/dc361efc28d450724a93ee1ed01650f805048cc3) on December 17, 2026. The [catalog](https://github.com/spitz-math/spitz-math.github.io/blob/dc361efc28d450724a93ee1ed01650f805048cc3/games/catalog.js) controls the hub. The [score decoder](https://github.com/spitz-math/spitz-math.github.io/blob/dc361efc28d450724a93ee1ed01650f805048cc3/games/scorecode.js) also retains historical IDs.

“Confirm” means the current assignment needs verification. Check with the current developer before taking over. A named owner for a remake applies only to that work.

| Game | Catalog ID | Score ID | Code owner |
| --- | --- | ---: | --- |
| [Brawl Buds](brawl_buds.md) | `brawl_buds` | 24 | Confirm |
| [Brick Breaker Overdrive](brick_breaker.md) | `brick_breaker` | 11 | Confirm (latest PR by Claude) |
| [Burger Blaster Deluxe](burger_blaster.md) | `burger_blaster` | 13 | Confirm |
| [Burger Shop](burger_shop.md) | `burger_shop` | 12 | Confirm |
| [Dash](dash.md) | `dash` | 7 | Confirm |
| [Fit Check](fit_check.md) | `fit_check` | 20 | Confirm |
| [Football Buds BLITZ](football_buds.md) | `football_buds` | 29 | Confirm |
| [Go Fish: Midnight Trench](fishing.md) | `fishing` | 10 | Claude |
| [Hoop Buds](hoop_buds.md) | `hoop_buds` | 22 | Claude (STREET) |
| [Mini Golf](mini_golf.md) | `mini_golf` | 9 | Confirm |
| [Monster Hill Climb](hill_climb.md) | `hill_climb` | 19 | Confirm |
| [Paint Royale](paint_royale.md) | `paint_royale` | 15 | Confirm |
| [Pinball](pinball.md) | `pinball` | 25 | Confirm |
| [Rocket Buds](rocket_buds.md) | `rocket_buds` | 23 | Confirm |
| [Rook & Ruin](rook_and_ruin.md) | `rook_and_ruin` | 26 | Confirm |
| [Shift Racer Turbo](shift_racer.md) | `shift_racer` | 3 | Confirm |
| [Skate](skate.md) | `skate` | 8 | Confirm |
| [Snake Arena](snake_arena.md) | `snake_arena` | 16 | Claude (rebuild) |
| [Splat Carnival](splat_range.md) | `splat_range` | 1 | Confirm |
| [Star Swarm HD](star_swarm.md) | `star_swarm` | 30 | Confirm |
| [Super Jump Man](jump_man_multiplication.md) | `jump_man_multiplication` | 31 | Confirm |

## Ownership trial

Starting December 17, 2026, either developer can take the lead on a new game. Existing assignments continue. One developer edits a game’s code at a time. Both can propose designs, contribute art, test builds and challenge decisions.

When switching owners, the outgoing developer records the exact build, outstanding changes, test results, unresolved questions and next step. The incoming developer confirms the handoff before editing. Keep private builds and notes in the agreed private channel.

## How to maintain a record

- Update the record alongside the build in the same PR. Keep the owner column and record consistent. Inactive games keep their last verified build, decisions, evidence and next action.
- Record the date, version, path and Git blob ID of the built file. Use `git hash-object games/<id>.html` to check the bytes. Reference the source revision in the review. Record uncommitted changes to shared scripts separately.
- Keep settled decisions, declined options and open questions distinct. Include the reason and a public source or decision date. Keep private discussions, student data, credentials and private work out of this repository.
- Link checks to the tested commit and exact target. For a new playtest attach the report with its SHA-256, adapter, runner and settings. Label skipped checks, author reports and independent results separately. A test page needs its own evidence.
- List reproducible bugs by impact, then the next action. Clear resolved items when verified. A proposed check does not mean a bug exists.
- The other developer reviews changes to shared files before release. Use the [review list](../../tools/review/review.json) and verify actual behavior. Release requires explicit approval in the working conversation.

## Reading the evidence

The original [ad546e07 snapshot](https://github.com/spitz-math/spitz-math.github.io/tree/ad546e07f7693dc950f91ac510a3f5f8d7f58df2) remains the reference for unchanged builds. All 21 catalog paths and score IDs were rechecked at dc361efc. Brick Breaker and Go Fish changed their catalog HTML. Snake Arena and Hoop Buds changed or added separate test pages. A matching HTML blob does not establish that linked scripts, assets or service workers stayed the same.

Check the actual adapter target, plan and job logs for every changed path. A green workflow can skip gameplay entirely or exercise only the solo game. A Chromebook viewport simulates screen size. Confirm device performance in class. Repository snapshots describe committed files. Deployment requires separate verification.
