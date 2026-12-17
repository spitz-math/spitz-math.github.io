# Fit Check (a Dress to Impress remix), built 2026-10-22

- Rebuild: `python3 build.py <skill>/assets/solo_game_starter.html play.js ../../fit_check.html`, then `python3 mult.py ../..` for the test copy
  (mult.py inlines questions.js + scorecode.js from that folder, empties the teacher lock and opens in multiplication facts; never ship it).
- play.js = the dressing room, clothes drawing, judging and runway (the starter's THE PLAY AREA). build.py = everything else (brand, colors, fonts
  Paytone One + Lexend, song "Strike a Pose", sounds, shop, keys, prefix fc-, save key fit_check_v1).
- Tests (need a test folder with questions.js that starts with a window.SpitzTopics stub, or the live lock redirects every set):
  rules.py (costs, owned pieces free, full outfits, walk rules, spotlight, reload mid-walk, end mid-walk, every theme can reach 15 stars),
  bot.py (25 s of real inputs on the _mult copy), gallery.py / models.py (every piece and 12 outfits as pictures), shop.py (shop wraps, end, 1366x620).
  embed.py embeds the fonts from a sparse clone of github.com/google/fonts (path at the top) for screenshots.
- Go-live notes: scorecode id 'starter' must become the new game id (20); save key fit_check_v1; tab emoji 👗; prefix fc.
