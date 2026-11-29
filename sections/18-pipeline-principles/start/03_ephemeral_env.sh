#!/usr/bin/env bash
# Ephemeral test environments with Docker Compose in CI
#
# Start a fresh app, test it, keep the evidence, destroy everything. Every time.
#
#   ./03_ephemeral_env.sh                    # green run, exit code 0
#   INJECT_DELAY=0.8 ./03_ephemeral_env.sh   # slow app, exit code 99
#
# The exit code of this script is the exit code of k6. That is the whole point.

# --- keep
# Shell safety and the working folder. Already there, not typed.
set -uo pipefail
cd "$(dirname "$0")" || exit 1
COMPOSE_FILE=03_compose.ci.yaml

# ---
# Give this run its own compose project name.
# The project name is the prefix of every container, network and volume.
# With a unique name, two pipelines on one build machine cannot touch each other.
# In CI you would use the build number; here the process id is good enough.


# ---
# Register the cleanup BEFORE anything is started.
# `trap ... EXIT` runs when the script ends for any reason: success, a failed
# threshold, Ctrl+C or a bug. The common mistake is to put `down` on the last
# line, where a failed test jumps over it and leaves containers behind.


# ---
# Run the test. `compose run` starts what k6 depends on first:
# the app, then the readiness gate, and only then k6.
# No `set -e` here on purpose: a failed threshold must not kill the script
# before we have saved the exit code.


# ---
# Say clearly what the number means, then hand the same number to the pipeline.
