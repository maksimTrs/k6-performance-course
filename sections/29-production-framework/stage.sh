#!/bin/bash
# Off-camera helper for the recordings of this section.
# Fills start/ with the FINISHED version of every file, except the files the
# lesson types on camera (given as arguments, relative to start/), which keep
# their comment-only starter. Then installs the npm packages once.
#   bash stage.sh src/framework/config/types.ts
set -e
cd "$(dirname "$0")"
keep=" $* "
(cd final && find . -type f -not -path './node_modules/*' -not -path './results/*' | sed 's#^\./##') | while read -r f; do
  case "$keep" in *" $f "*) continue ;; esac
  mkdir -p "start/$(dirname "$f")"
  cp "final/$f" "start/$f"
done
mkdir -p start/results
[ -d start/node_modules ] || (cd start && npm ci --no-audit --no-fund >/dev/null)
echo "staged: everything finished except: ${*:-nothing}"
