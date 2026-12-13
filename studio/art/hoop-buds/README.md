# Hoop Buds hero art (not wired into the game yet)

`hero_dribble_v4_cut.png`: 6 dribble poses, 6 cells of 440x624 (sheet 2640x624), white background.
Mechanical cut of the approved Sprite Drop sheet 3f089a54 (Hero_Dribble_v4.png, sha256 4bf867e5...):
each figure cut along its own outline with 3 px padding, centred in its cell, feet on y=611.
No resize, no repaint. Poses: 1 stand high, 2 stand low (push), 3-5 running A/B/C, 6 crossover.

`hero_dribble_v4_cut.json`: cell size, feet line and the palm anchor (centre of the cyan dot, cell px)
for each pose: where the ball meets the hand. The cyan dots are still in the art; paint over or mask
them at import (they sit under the ball).
