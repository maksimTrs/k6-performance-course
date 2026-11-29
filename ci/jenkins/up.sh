#!/usr/bin/env bash
# Build and start the course Jenkins, then wait until it is really ready.
#
#   ci/jenkins/up.sh
set -euo pipefail
cd "$(dirname "$0")"

# First run: create .env from the example.
if [ ! -f .env ]; then
  cp .env.example .env
  echo "created ci/jenkins/.env from .env.example (change JENKINS_ADMIN_PASSWORD if you like)"
fi

# Find the group that owns the Docker socket AS A CONTAINER SEES IT.
# On Linux that is the host's docker group; on Docker Desktop it is 0.
gid="$(docker run --rm -v /var/run/docker.sock:/var/run/docker.sock busybox stat -c %g /var/run/docker.sock)"
if grep -q '^DOCKER_GID=' .env; then
  sed -i.bak "s/^DOCKER_GID=.*/DOCKER_GID=${gid}/" .env && rm -f .env.bak
else
  echo "DOCKER_GID=${gid}" >> .env
fi

docker compose up -d --build

echo -n "waiting for Jenkins "
for _ in $(seq 1 120); do
  # /login answers 200 only when Jenkins has finished starting.
  if [ "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:8090/login)" = "200" ]; then
    echo " ready: http://localhost:8090"
    exit 0
  fi
  echo -n "."
  sleep 2
done
echo " Jenkins did not start. Look at: docker compose logs jenkins" >&2
exit 1
