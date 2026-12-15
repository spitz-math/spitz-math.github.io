#!/usr/bin/env bash
# Go-live copy of a playtest fix: a fresh branch from origin/main holding ONLY the fix (every file the task branch
# changed except studio/review/, where the screenshots, playtest.json and test copy live). Run it from a project
# thread when Kody says push it on a playtest fix; open the PR from the new branch, close the task's draft PR.
#   tools/qa/playtest_golive.sh <task8> <new-branch>
set -euo pipefail
task="$1"; new="$2"; src="origin/claude/task-$task"
git fetch -q origin main "claude/task-$task"
files=$(git diff --name-only --diff-filter=ACMR origin/main..."$src" | grep -v '^studio/review/' || true)
gone=$(git diff --name-only --diff-filter=D origin/main..."$src" | grep -v '^studio/review/' || true)
[ -n "$files$gone" ] || { echo "no game changes on $src"; exit 1; }
git checkout -q -B "$new" origin/main
[ -z "$files" ] || git checkout "$src" -- $files
[ -z "$gone" ] || git rm -q $gone
git diff --cached --stat
echo "Staged on $new. Check the build hash matches the passing retest, then commit and push."
