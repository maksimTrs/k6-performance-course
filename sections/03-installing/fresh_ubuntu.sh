#!/usr/bin/env bash
# A throwaway Ubuntu 24.04 machine for practising the installs of this section.
#
#   bash fresh_ubuntu.sh            # create it (replaces an old one) and print the command to enter it
#   docker exec -it -u student -w /home/student fresh-ubuntu bash
#   docker rm -f fresh-ubuntu       # throw it away
#
# The container has what a desktop Ubuntu has and nothing more: a normal user "student" who may use sudo.
# --network host lets "localhost:3333" inside it reach QuickPizza on your machine (Linux only).
# The section's final/ folder is mounted read-only at /course.
# Optional: WITH="k6 node" installs those off camera first (for lessons that need them);
# NAME=<container name>; MARKER_DIR=<dir> also writes a bash rc file there whose prompt touches
# <dir>/prompt_ready (used by the course recorder to know when a command has finished). The rc file is written to
# RC_DIR (default $HOME/k6c/lane2) and the PARENT of MARKER_DIR is mounted at the same path, so the marker still
# lands when the recorder recreates MARKER_DIR after this script ran.
set -euo pipefail
NAME="${NAME:-fresh-ubuntu}"
HERE="$(cd "$(dirname "$0")" && pwd)"
UID_HOST="$(id -u)"
docker rm -f "$NAME" >/dev/null 2>&1 || true
EXTRA=()
if [ -n "${MARKER_DIR:-}" ]; then
  mkdir -p "$MARKER_DIR"
  RC_DIR="${RC_DIR:-$HOME/k6c/lane2}"; mkdir -p "$RC_DIR"
  PARENT="$(dirname "$MARKER_DIR")"
  EXTRA=(-v "$PARENT:$PARENT" -v "$RC_DIR:$RC_DIR:ro")
  {
    echo "export PS1='\$ '"
    echo "export TERM=xterm-256color"
    echo "bind 'set enable-bracketed-paste off' 2>/dev/null"
    echo "PROMPT_COMMAND='__e=\$?; echo \"\$(date +%s.%N) \$__e\" > $MARKER_DIR/prompt_ready'"
    echo "clear"
  } > "$RC_DIR/fresh_rc"
  chmod 644 "$RC_DIR/fresh_rc"
fi
docker run -d --name "$NAME" --network host -v "$HERE/final:/course:ro" "${EXTRA[@]}" ubuntu:24.04 sleep infinity >/dev/null
docker exec "$NAME" bash -c "userdel -r ubuntu >/dev/null 2>&1 || true; apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq sudo >/dev/null \
  && useradd -m -s /bin/bash -u $UID_HOST student \
  && echo 'student ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/student \
  && echo 'Defaults env_keep += \"DEBIAN_FRONTEND\"' >> /etc/sudoers.d/student"
for w in ${WITH:-}; do
  case "$w" in
    k6) docker exec "$NAME" bash -c "export DEBIAN_FRONTEND=noninteractive; apt-get install -y -qq curl gpg >/dev/null \
          && curl -fsSL https://dl.k6.io/key.gpg | gpg --dearmor -o /usr/share/keyrings/k6-archive-keyring.gpg \
          && echo 'deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main' > /etc/apt/sources.list.d/k6.list \
          && apt-get update -qq && apt-get install -y -qq k6 >/dev/null" ;;
    node) docker exec "$NAME" bash -c "export DEBIAN_FRONTEND=noninteractive; apt-get install -y -qq curl >/dev/null \
          && curl -fsSL https://deb.nodesource.com/setup_lts.x | bash - >/dev/null && apt-get install -y -qq nodejs >/dev/null" ;;
  esac
done
echo "ready: docker exec -it -u student -w /home/student $NAME bash"
