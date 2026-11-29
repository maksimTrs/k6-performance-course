#!/bin/bash
# Creates (or updates) the Jenkins job "perf-framework" of the course Jenkins (ci/jenkins, port 8090).
# 1. copies this framework into the repository Jenkins clones (~/k6c/svc on the course machines) and commits it,
# 2. posts jenkins-job.xml ("Pipeline script from SCM", ci/Jenkinsfile) to Jenkins.
# The admin password is read from ci/jenkins/.env and never printed.
set -e
here="$(cd "$(dirname "$0")/.." && pwd)"
svc="${COURSE_SVC:-$HOME/k6c/svc}"
mkdir -p "$svc/sections/29-production-framework/final"
rsync -a --delete --exclude node_modules --exclude 'results/*' "$here/" "$svc/sections/29-production-framework/final/"
(cd "$svc" && git add -A sections/29-production-framework && git -c user.name=course -c user.email=course@example.invalid commit -qm "production framework" || true)
set -a; . "$svc/ci/jenkins/.env"; set +a
J="${JENKINS_URL:-http://localhost:8090}"; JAR="$(mktemp)"; trap 'rm -f "$JAR"' EXIT
A=(--silent --show-error --user "${JENKINS_ADMIN_ID}:${JENKINS_ADMIN_PASSWORD}" --cookie-jar "$JAR" --cookie "$JAR")
CRUMB="$(curl "${A[@]}" "$J/crumbIssuer/api/json" | sed -E 's/.*"crumb":"([^"]+)".*/\1/')"
if [ "$(curl "${A[@]}" -o /dev/null -w '%{http_code}' "$J/job/perf-framework/api/json")" = 200 ]; then
  curl "${A[@]}" -H "Jenkins-Crumb: $CRUMB" -H 'Content-Type: application/xml' -X POST --data-binary @"$here/ci/jenkins-job.xml" "$J/job/perf-framework/config.xml"
else
  curl "${A[@]}" -H "Jenkins-Crumb: $CRUMB" -H 'Content-Type: application/xml' -X POST --data-binary @"$here/ci/jenkins-job.xml" "$J/createItem?name=perf-framework"
fi
echo "job perf-framework ready"
