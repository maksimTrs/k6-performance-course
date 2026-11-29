#!/usr/bin/env bash
# Skills and project rules so the AI follows your framework.
# Copies the rules file and the skill to the places Claude Code reads them.
#   bash sections/23-ai-write-tests/final/09_install_rules.sh [project-root]
set -euo pipefail

# --- keep
# Paths: where this lesson's files are, and the project we install into (default: the repo root).
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="${1:-$(cd "$HERE/../../.." && pwd)}"

# ---
# CLAUDE.md in the project root is read at the start of EVERY Claude Code session.
# Keep it short: hard rules and where things go. Long text here costs tokens on every request.
# We do not overwrite a file you already have.
if [ -f "$ROOT/CLAUDE.md" ]; then
  echo "kept existing $ROOT/CLAUDE.md (compare it with 09_project_rules/CLAUDE.md)"
else
  cp "$HERE/09_project_rules/CLAUDE.md" "$ROOT/CLAUDE.md"
  echo "wrote $ROOT/CLAUDE.md"
fi

# ---
# A skill is a folder with a SKILL.md. Claude Code reads only its name and description
# at start, and opens the body when a request matches the description.
# That is why the detailed framework rules live in a skill and not in CLAUDE.md.
# `k6 x agent init` wrote eleven k6 skills to the same folder; ours sits next to them.
mkdir -p "$ROOT/.claude/skills/course-k6-framework"
cp "$HERE/09_project_rules/skills/course-k6-framework/SKILL.md" "$ROOT/.claude/skills/course-k6-framework/SKILL.md"
echo "wrote $ROOT/.claude/skills/course-k6-framework/SKILL.md"

# ---
# Check what a session will load. The frontmatter must have a name and a description,
# or the skill is never offered to the model.
head -4 "$ROOT/.claude/skills/course-k6-framework/SKILL.md"
ls "$ROOT/.claude/skills" | sed 's/^/  skill: /'
