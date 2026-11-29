#!/bin/sh
# Companion of the lint lesson: a git pre-commit hook.
# Git runs this file before every commit. If it exits with an error, there is no commit.
# Install it for a clone (from the folder that has package.json):
#   git config core.hooksPath .githooks      and save this file as .githooks/pre-commit
# The framework has the real one: framework/.githooks/pre-commit, installed by `make hooks`.

# ---
# set -e stops at the first failing command, so one failure blocks the commit.
set -e

# ---
# Type check first: k6 never checks types, so this is the only place a type error is caught
# before the test runs.
npx --no-install tsc --noEmit

# ---
# Lint, and fail on warnings too. A warning nobody has to fix is a warning nobody reads.
npx --no-install eslint -c 07_eslint.config.mjs --max-warnings 0 --ignore-pattern 07_bad_example.ts .

# ---
# Format check. It changes nothing; it only says which files are not formatted.
# Run `npx prettier --write .` to fix them, then commit again.
npx --no-install prettier --check .
