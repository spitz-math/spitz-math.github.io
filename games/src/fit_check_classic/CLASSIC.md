# Fit Check classic: historical build scripts (reference only)

These are the scripts that built the original Fit Check (2026-10-22 to 10-24), copied here on 2026-12-17 so the rebuild has the history in git. They were kept outside the repo until now.

**They no longer rebuild the live page.** `build.py` stops with "replace failed" against the current solo starter (it was changed on 2026-11-16; that version is kept here as `solo_game_starter_2026-11-16.html`), and the live page has received later shared passes. The real baseline is `games/fit_check.html` at main 8e0cbe703c98177cf5815abcc77cb58def9892ce (git blob e98d4d78795217a66858324e043bea074a79c8eb, sha256 2e5b6bbeb18c80dcfb6c6cdc72fe3928fdab52e21bf2798c7200daab5308339d). Every code line of `play.js` is inside that page.

Useful pieces for the rebuild:
- `rules.py`: rule checks (costs, owned pieces free, full outfits, walk rules, every theme can reach 15 stars).
- `play.js`: the dressing room, code-drawn clothes and models, judging, runway pose battle, CPU rivals.
- `dbg.py`, `bot.py`, `models.py`, `gallery.py`: debug, a short real-input bot run, and picture sheets of every piece.

Paths inside the scripts (`/mnt/project-files/...`, `<skill>/assets/...`) point at Claude's old private workspace and won't resolve here. Screenshots were left out. Don't build from this folder; the rebuild starts from the remake kit (`games/new/remake_kit/new_game.py`).
