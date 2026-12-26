#!/usr/bin/env bash
# Refuses a commit whose finished site in docs/ does not belong to its source. Runs after the build. The
# build works with the files on disk, not with what is staged, so nothing of either may be left unstaged.
# It only stops and adds nothing itself: that would commit half-finished work along with the site.
set -euo pipefail

files=(
	src public messages project.inlang index.html
	vite.config.ts tsconfig.json package.json bun.lock
	docs/index.html docs/assets
)
# A commit without any of them, like a to-do, does not mind unfinished work.
if git diff --cached --quiet -- "${files[@]}"; then exit 0; fi

# The second column is empty when all of a file is staged.
unstaged=$(git status --porcelain -- "${files[@]}" | grep -v '^[^?] ' || true)
if [ -n "$unstaged" ]; then
	echo "The finished site has been built, but this commit would not match it. Not staged:" >&2
	echo "$unstaged" >&2
	echo "Stage what belongs to the commit, the site with" >&2
	echo "  git add docs/index.html docs/assets" >&2
	echo "and set aside source files that do not belong to it. Then commit again." >&2
	exit 1
fi
