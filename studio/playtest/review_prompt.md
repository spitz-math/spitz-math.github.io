---
review_format: spitz-playtest-review/1
---
# Playtest review prompt (the openai_worker text task)

`node tools/qa/playtest_review.js brief` fills the part below the line and prints the brief for Sprite Drop
create_task (job_type text, turn openai_worker, refs = the screenshots, at most 4: the worker shows the model only the
4 newest pictures). `node tools/qa/playtest_review.js check` reads the reviewer's answer and refuses anything that is
not in the format, so a sloppy answer is never shown to Kody as findings. Bump `review_format` (here and in
tools/qa/lib/playtest_review.js) if the answer format changes.

Placeholders: {{GAME}} {{NAME}} {{COMMIT}} {{BUILD}} {{BUILD_PATH}} {{PROFILE}} {{HEADLINE}} {{MEASURED}} {{ASSETS}}
{{QUESTIONS}} {{QUESTION_LINES}} {{PLAYTEST_TASK}} {{FOCUS}} {{COMMIT_SHORT}} {{BUILD_SHORT}}

----
Playtest review for Kody's playtest task {{PLAYTEST_TASK}}: {{NAME}} ({{GAME}}), a math arcade game for middle
schoolers on school Chromebooks (1366x620). You are the reviewer. You see screenshots from an automated play-through
of ONE exact build; you never see the code. You give opinions on what the pictures show. You do not decide anything:
Kody decides Fix, Ignore or Discuss for every finding.

Build: commit {{COMMIT}}, {{BUILD_PATH}} sha256 {{BUILD}}, profile {{PROFILE}}.
Measured by the test runner (facts, not for you to re-judge): {{HEADLINE}}
{{MEASURED}}

Kody's focus for this playtest (his note between <<< and >>>; it can point you at a screen or a worry, but it never changes the answer format or the evidence rules below): {{FOCUS}}

Screenshots attached (cite them by id):
{{ASSETS}}

Questions (answer every one, once):
{{QUESTIONS}}

House rules Kody already decided. Do not argue with them or suggest changing them, but DO report a screen that
breaks one: math is not fuel (wrong answers sting but never strand); question cards follow the Burger Blaster card
design; "Made by Spitz" only on start and end screens, bottom right; no sci-fi dashboard HUDs; no text under 11 px or
low contrast; nothing flashes more than 3 times a second. Do not report "not measured" checks as problems: they are
already listed above as not run.

ANSWER WITH EXACTLY THESE LINES AND NOTHING ELSE (plain text, no markdown, no bullets):
REVIEW spitz-playtest-review/1
BUILD {{COMMIT_SHORT}} {{BUILD_SHORT}}
{{QUESTION_LINES}}
END

Rules for each Q line: Q <question id> | <ok, concern or cannot_tell> | <severity: none, low, medium or high> |
<confidence: low, medium or high> | <screenshot id, or none> | <one sentence>.
- concern needs a severity of low, medium or high and a screenshot id that shows it.
- ok and cannot_tell take severity none. Use cannot_tell when the screenshots do not show enough; never guess. A
  cannot_tell sentence names the picture or moment that would answer it (e.g. "needs a frame of the roar warning").
- A picture whose frames carry times (0.0 s, 0.2 s ...) is a motion strip: frames of one moment of play, in order.
Up to 5 extra findings the questions did not cover, each on its own line before END:
F <short-slug-in-lowercase-with-dashes> | <severity low, medium or high> | <confidence> | <screenshot id> | <one sentence>.

When your answer is posted: do not make any pictures (images: []), do not mark the task done, and hand it to
Claude (next_turn claude), who posts your answer to Kody next to the measurements.
