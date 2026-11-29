#!/usr/bin/env bash
# Projects and the test list from the CLI
#
# needs-owner-account. New in k6 v2: read your cloud projects, tests and load
# zones from the terminal, as a table for people or as JSON for scripts.
#
#   ./04_projects_and_tests.sh
#
# Without a login it stops at the first check and says so.

# Run for real on 2026-11-20: three tables, and projects.json holds id, name, is_default for each project.

# --- keep
# Shell safety and the working folder. Already there, not typed.
set -euo pipefail

# ---
# Are we logged in? `k6 cloud login -s` prints the stored settings.
# K6_CLOUD_TOKEN in the environment counts as well. Checking first gives one
# clear message instead of three identical errors.


# ---
# Projects. A project is a folder for tests, usually one per team or system.
# The table shows each project's id, and the id is what the other commands want.


# ---
# The same list as JSON. Anything a script should read must come from --json:
# the table layout is for humans and may change between versions.


# ---
# Tests in one project. Without --project-id k6 uses the default project of
# your login. K6_PROJECT_ID lets this script point at another one.


# ---
# Load zones your stack may use, including private ones, and whether each is
# available right now. The codes in the first column are what goes into
# options.cloud.distribution (the load zones script).
