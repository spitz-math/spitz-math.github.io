# Arcade student profiles: sign-in proof of concept

School Google sign-in for Arcade profiles. Used by Hoop Buds STREET (match tickets) and the Fit Check rebuild test page (saved careers).
Separate from Checkpoint: its own Apps Script project, its own Sheet, its own secrets.

- `apps_script/Code.gs`: the web app (Kody deploys it from his school account).
- `../../arcade/profile-test/index.html`: the test page (noindex, not on the hub or in the catalog).
- `test/gas_test.js`: runs Code.gs in Node with fake Apps Script services. `node tools/profiles/test/gas_test.js tools/profiles/apps_script/Code.gs`

## Deploy (once, school account)
1. script.google.com > New project "Spitz Arcade Profiles". Paste `Code.gs`.
2. Run `setup()` once and accept the prompt. It makes the Sheet "Spitz Arcade Profiles (not Checkpoint)" in your Drive.
3. Deploy > New deployment > Web app. Execute as: **Me**. Who has access: **Anyone within the school domain**.
4. Updating the code later: Deploy > Manage deployments > pencil > Version: New version > Deploy. The URL stays the same.
5. Test page: https://spitzmath.com/arcade/profile-test/ (the address is built in; `?api=<url>` overrides it).

## What leaves the script
A profile id (keyed hash of the email), a display hint for the student's own screen ("Jane D." or "your school account"), signed match tickets and the profile JSON. Every call runs through the hidden sign-in frame with google.script.run, signed in as the student: a domain-only web app refuses plain fetch calls from another site. Emails stay in the Sheet's `people` tab for recovery only.

## Rules this keeps
- Score codes, the Google Form and the leaderboard are untouched. Nothing here loads scorecode.js.
- The page saves nothing about the student on the device (only a random Chromebook label for test reports).
- Guests get the 4 starters and nothing is saved or queued for them.
- One finished match counts once: server-signed match tickets, a minimum match length, a match id list and spacing between counted matches.

## Saved careers (Fit Check, 2026-12-18)
`loadProgress` / `saveProgress` keep one record per student per game in the `progress` tab (row key `profile_id|game`; only games listed in `PROGRESS_GAMES`, today `fit_check`, up to 45,000 characters). Every save names the revision it was built on (a stale save is refused with the newer career, which the game merges) and carries a save id: the last 40 ids are kept, so a resend after a lost reply answers `dup` instead of counting twice. A row that can't be read fails closed (nothing is overwritten). After pasting this version: run `setup()` once (it adds the `progress` tab), then Manage deployments > New version.

## Recovery
Add a row to the `recover` tab (school email, game id, matches to add) and run `recoverFromSheet()` from the editor. Each row applies once. **Always add new rows at the bottom; never reuse, sort or move recover rows** (a row's number is part of its recovery id). Later: a per-row UUID.

## Names
`names` tab: column A = Checkpoint Student Code (needs Checkpoint's STUDENT_KEY copied into this script's property `CHECKPOINT_STUDENT_KEY`), student ID or school email; column B = full name or First L. It always wins over a name the student typed.
