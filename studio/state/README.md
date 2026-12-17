# Arcade game records

Open the game’s record before changing it. The catalog ID is also the filename. The [catalog](../../games/catalog.js) controls what the hub shows. [Score codes](../../games/scorecode.js) preserve compatibility with earlier results.

| Game | Catalog ID | Score ID |
| --- | --- | ---: |
| [Brawl Buds](brawl_buds.md) | `brawl_buds` | 24 |
| [Brick Breaker Overdrive](brick_breaker.md) | `brick_breaker` | 11 |
| [Burger Blaster Deluxe](burger_blaster.md) | `burger_blaster` | 13 |
| [Burger Shop](burger_shop.md) | `burger_shop` | 12 |
| [Dash](dash.md) | `dash` | 7 |
| [Fit Check](fit_check.md) | `fit_check` | 20 |
| [Football Buds BLITZ](football_buds.md) | `football_buds` | 29 |
| [Go Fish](fishing.md) | `fishing` | 10 |
| [Hoop Buds](hoop_buds.md) | `hoop_buds` | 22 |
| [Mini Golf](mini_golf.md) | `mini_golf` | 9 |
| [Monster Hill Climb](hill_climb.md) | `hill_climb` | 19 |
| [Paint Royale](paint_royale.md) | `paint_royale` | 15 |
| [Pinball](pinball.md) | `pinball` | 25 |
| [Rocket Buds](rocket_buds.md) | `rocket_buds` | 23 |
| [Rook & Ruin](rook_and_ruin.md) | `rook_and_ruin` | 26 |
| [Shift Racer Turbo](shift_racer.md) | `shift_racer` | 3 |
| [Skate](skate.md) | `skate` | 8 |
| [Snake Arena](snake_arena.md) | `snake_arena` | 16 |
| [Splat Carnival](splat_range.md) | `splat_range` | 1 |
| [Star Swarm HD](star_swarm.md) | `star_swarm` | 30 |
| [Super Jump Man](jump_man_multiplication.md) | `jump_man_multiplication` | 31 |

## Ownership trial

Starting December 17, 2026, either developer can take the lead on a new game. Existing assignments continue. One developer edits a game’s code at a time. Both can propose designs, contribute art, test builds and challenge decisions.

When switching owners, the outgoing developer records the exact build, outstanding changes, test results, unresolved questions and next step. The incoming developer confirms the handoff before editing. Keep private builds and notes in the agreed private channel.

## How to maintain a record

- The developer working on a game updates its record with the build in the same PR. Confirm ownership before editing. An empty assignment does not establish that nobody is working on the game.
- Record the date, version, path and Git blob ID of the built file. Use `git hash-object games/<id>.html` to check the bytes. Reference the source revision in the review. Record uncommitted changes to shared scripts separately.
- Keep settled decisions, declined options and open questions distinct. Include the reason and a public source or decision date. Keep private discussions, student data, credentials and private work out of this repository.
- Link checks to the tested commit and exact target. For a new playtest attach the report with its SHA-256, adapter, runner and settings. Label skipped checks, author reports and independent results separately. A test page needs its own evidence.
- List reproducible bugs by impact, then the next action. Clear resolved items when verified. A proposed check does not mean a bug exists.
- The other developer reviews changes to shared files before release. Use the [review list](../../tools/review/review.json) and verify actual behavior. Release requires explicit approval in the working conversation.

## Reading the initial records

The first snapshot uses [main at ad546e07](https://github.com/spitz-math/spitz-math.github.io/tree/ad546e07f7693dc950f91ac510a3f5f8d7f58df2) and the December 17, 2026 development handoff. Version labels describe the handoff. The linked HTML and Git blob identify the repository build. The owner field describes public assignments only. No new game assignments were made.

The initial QA entries cite observed baseline play-throughs in GitHub Actions. The Chromebook setting simulates a viewport. It cannot establish performance on a classroom device. Recheck the build and shared scripts before carrying a result forward.
