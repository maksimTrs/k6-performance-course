#!/usr/bin/env bash
# Freestyle job running k6
#
# This is the text of the "Execute shell" build step of the job k6-02-freestyle.
# A freestyle job is a form: where is the code, what command, what to keep.
# Jenkins checks out the repo into the workspace and runs this from there.
#
# Try it outside Jenkins:  bash sections/20-jenkins/final/02_freestyle_build_step.sh

# ---
# Stop at the first failing command and treat unset variables as errors.
# Jenkins itself runs shell steps with `sh -xe`, but saying it here makes the
# script behave the same on your laptop.
set -eu

# ---
# Where is the app? LOCAL_BASE_URL is a global Jenkins variable
# (Manage Jenkins > System > Global properties). Jenkins runs in a container,
# so "localhost" would be the Jenkins container itself, not your machine.
# From inside a container your machine is called host.docker.internal.
export BASE_URL="${LOCAL_BASE_URL:-http://localhost:3333}"
echo "k6 $(k6 version)"
echo "target: $BASE_URL"

# ---
# Start clean. A freestyle workspace is reused between builds, so files from
# the last build are still there. Without this, a build that writes no report
# would happily archive the old one.
rm -rf results
mkdir -p results

# ---
# Name the run. BUILD_TAG is set by Jenkins, for example "jenkins-k6-02-freestyle-7".
# Outside Jenkins it does not exist, so fall back to "local".
export TESTID="${BUILD_TAG:-local}"

# ---
# Run k6 as the LAST command of the step.
# The exit code of the last command is the result of the build step:
# 0 makes the build blue, 99 (a crossed threshold) makes it red.
# Do not add `|| true` and do not pipe the output into another command:
# both replace k6's exit code and the build is green forever.
k6 run --quiet ci/tests/smoke.js
