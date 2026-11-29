#!/usr/bin/env bash
# Saves a PNG of a Grafana page with headless Chrome. Proof that data shows up.
#
#   tools/screenshot.sh <output.png> "<grafana path and query>" [width] [height] [wait-ms]
#   tools/screenshot.sh k6.png "/d/k6-test-run/k6-test-run?var-testid=my-run&from=now-10m&to=now"
#
# kiosk hides the menus so the picture is only the dashboard.
set -euo pipefail
OUT="$1"; PAGE="$2"; W="${3:-1920}"; H="${4:-1300}"; WAIT="${5:-12000}"
GRAFANA="${GRAFANA_URL:-http://localhost:3000}"
SEP="?"; case "$PAGE" in *\?*) SEP="&";; esac
# A full URL (http...) is used as it is, so the same tool can capture Alloy or Prometheus.
case "$PAGE" in http*) URL="$PAGE";; *) URL="${GRAFANA}${PAGE}${SEP}kiosk=1&theme=dark";; esac
CHROME="$(command -v google-chrome || command -v chromium || command -v chromium-browser)"
PROFILE="$(mktemp -d)"
"$CHROME" --headless=new --no-sandbox --disable-gpu --hide-scrollbars \
  --user-data-dir="$PROFILE" --window-size="${W},${H}" \
  --virtual-time-budget="$WAIT" --run-all-compositor-stages-before-draw \
  --screenshot="$OUT" "$URL" >/dev/null 2>&1
rm -rf "$PROFILE"
ls -l "$OUT" | awk '{print $5, $9}'
