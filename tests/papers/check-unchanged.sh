#!/usr/bin/env bash
# Refuses to change or remove a sample of a printed paper. New samples are fine.
# Without an argument it looks at what is staged, otherwise at everything since that commit.
set -euo pipefail

compare=(--cached HEAD)
if [ $# -gt 0 ]; then compare=("$1" HEAD); fi

changed=$(git diff "${compare[@]}" --no-renames --diff-filter=a --name-only -- 'tests/papers/*.json')
if [ -n "$changed" ]; then
	echo "Printed papers cannot be changed, so their samples must stay as they are:" >&2
	echo "$changed" >&2
	echo "See tests/papers/README.md." >&2
	exit 1
fi
