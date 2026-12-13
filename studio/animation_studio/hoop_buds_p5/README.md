# Animation Studio P5: Hoop Buds jump shot (first production test)

- `hoop_bud_hero_jump_shot_sheet.png` (1440x1200, 4x3 cells of 360x400) is built by `sheet.py` from the game's approved bobblehead
  atlas (`games/src/hoop_buds_remake/art/hero_bobble.webp`, Sprite Drop approvals 70c1f4fe + b73b7c0e). Feet sit on row 386 of each cell, and
  the body is centred on the chest. Cells: ready, dribble, gather, load, release, follow_through, run1-6. `sheet.json` has the cell boxes and ball spots.
- `hoop_bud_ball_96.png` is the game's code-drawn cartoon ball (`ball.js`), one frame, 96x96. It is a separate picture that attaches to `held_object`.
- Both are dropped to Sprite Drop as HELD pictures (Kody approves the art); the animation project lives in spitz.dev.
