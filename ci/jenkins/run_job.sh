#!/usr/bin/env bash
# Start a Jenkins job from the terminal, wait for it, print the console log.
# Exit code: 0 if the build result is SUCCESS, 1 otherwise.
#
#   ci/jenkins/run_job.sh k6-03-declarative
#   ci/jenkins/run_job.sh k6-06-parameters TEST_TYPE=load ENVIRONMENT=staging
#
# Reads JENKINS_ADMIN_ID / JENKINS_ADMIN_PASSWORD from ci/jenkins/.env.
set -euo pipefail
cd "$(dirname "$0")"
# shellcheck disable=SC1091
set -a; . ./.env; set +a

JENKINS="${JENKINS_URL:-http://localhost:8090}"
JOB="${1:?usage: run_job.sh <job> [NAME=value ...]}"
shift
JAR="$(mktemp)"
trap 'rm -f "$JAR"' EXIT
AUTH=(--silent --show-error --user "${JENKINS_ADMIN_ID}:${JENKINS_ADMIN_PASSWORD}" --cookie-jar "$JAR" --cookie "$JAR")

# Jenkins wants a CSRF "crumb" with every POST. The crumb is tied to the session cookie.
CRUMB="$(curl "${AUTH[@]}" "$JENKINS/crumbIssuer/api/json" | sed -E 's/.*"crumb":"([^"]+)".*/\1/')"

# Stop at once when the job does not exist (or Jenkins is down), instead of waiting for a build that never comes.
CODE="$(curl "${AUTH[@]}" --output /dev/null --write-out '%{http_code}' "$JENKINS/job/$JOB/api/json" || true)"
if [ "$CODE" != "200" ]; then
  echo "run_job: job '$JOB' not found at $JENKINS (HTTP $CODE)" >&2
  exit 2
fi

NEXT="$(curl "${AUTH[@]}" "$JENKINS/job/$JOB/api/json?tree=nextBuildNumber" | sed -E 's/.*"nextBuildNumber":([0-9]+).*/\1/')"

if [ "$#" -gt 0 ]; then
  ARGS=()
  for kv in "$@"; do ARGS+=(--data-urlencode "$kv"); done
  curl "${AUTH[@]}" -H "Jenkins-Crumb: $CRUMB" -X POST "$JENKINS/job/$JOB/buildWithParameters" "${ARGS[@]}"
else
  curl "${AUTH[@]}" -H "Jenkins-Crumb: $CRUMB" -X POST "$JENKINS/job/$JOB/build"
fi
echo "started $JOB #$NEXT"

# Wait until the build exists and has a result.
RESULT=null
for _ in $(seq 1 600); do
  RESULT="$(curl "${AUTH[@]}" "$JENKINS/job/$JOB/$NEXT/api/json?tree=result" 2>/dev/null | sed -nE 's/.*"result":"?([A-Z_a-z]+)"?.*/\1/p' || true)"
  if [ -n "$RESULT" ] && [ "$RESULT" != "null" ]; then break; fi
  sleep 2
done

curl "${AUTH[@]}" "$JENKINS/job/$JOB/$NEXT/consoleText"
echo
echo "== $JOB #$NEXT finished: $RESULT"
[ "$RESULT" = "SUCCESS" ]
