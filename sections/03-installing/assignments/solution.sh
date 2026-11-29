#!/usr/bin/env bash
# Setup check. Run from the repository root:  bash sections/03-installing/assignments/solution.sh
# Prints OK or MISSING for each tool the course needs.

# --- keep
# Imports, settings and helpers. They are already in the start file.
BASE_URL="${BASE_URL:-http://localhost:3333}"
bad=0
# have <label> <command...>  runs the command and prints its first line of output
have() {
  local label="$1"; shift
  local out
  if out=$("$@" 2>&1 | head -n 1) && [ -n "$out" ]; then
    printf 'OK       %-16s %s\n' "$label" "$out"
  else
    printf 'MISSING  %-16s (%s)\n' "$label" "$*"; bad=1
  fi
}

# ---
# The tools, one line each. java prints its version on standard error,
# which is why the helper reads both streams.
have "k6" k6 version
have "node" node --version
have "docker" docker --version
have "docker compose" docker compose version
have "git" git --version
have "java" java -version
have "python" python3 --version

# ---
# The application under test must answer on the readiness endpoint.
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE_URL/ready")
if [ "$code" = "200" ]; then
  printf 'OK       %-16s %s\n' "quickpizza" "$BASE_URL/ready -> 200"
else
  printf 'MISSING  %-16s %s\n' "quickpizza" "$BASE_URL/ready -> $code (see the QuickPizza lesson)"; bad=1
fi

# ---
# Exit code 0 only when everything is there, so this can be used in CI.
[ "$bad" = 0 ] && echo "READY for the next section" || { echo "NOT READY"; exit 1; }
