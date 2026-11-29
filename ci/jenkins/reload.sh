#!/usr/bin/env bash
# Apply changes in casc/jenkins.yaml or casc/jobs.groovy to the running Jenkins,
# without a restart and without losing build history.
#
#   ci/jenkins/reload.sh
#
# Same as: Manage Jenkins > Configuration as Code > Reload existing configuration.
set -euo pipefail
cd "$(dirname "$0")"
# shellcheck disable=SC1091
set -a; . ./.env; set +a

JENKINS="${JENKINS_URL:-http://localhost:8090}"
JAR="$(mktemp)"
trap 'rm -f "$JAR"' EXIT
AUTH=(--silent --show-error --user "${JENKINS_ADMIN_ID}:${JENKINS_ADMIN_PASSWORD}" --cookie-jar "$JAR" --cookie "$JAR")

CRUMB="$(curl "${AUTH[@]}" "$JENKINS/crumbIssuer/api/json" | sed -E 's/.*"crumb":"([^"]+)".*/\1/')"
CODE="$(curl "${AUTH[@]}" -H "Jenkins-Crumb: $CRUMB" -X POST --output /dev/null --write-out '%{http_code}' "$JENKINS/configuration-as-code/reload")"

case "$CODE" in
  200|302) echo "configuration reloaded" ;;
  *) echo "reload failed (HTTP $CODE). Look at: docker compose logs jenkins" >&2; exit 1 ;;
esac
