#!/usr/bin/env bash
# Helper for the seeding lesson: a throwaway Postgres 16 for the seeding lesson, on port 18132.
# It is NOT the SlowShop database. Seed and break it as much as you like.
# Usage: ./helpers/pg-start.sh        stop and delete it with: ./helpers/pg-stop.sh
set -euo pipefail
NAME="${SEED_PG_NAME:-k6course-seed-pg}"
if docker ps --format '{{.Names}}' | grep -qx "$NAME"; then echo "$NAME already running"; exit 0; fi
docker run -d --name "$NAME" -e POSTGRES_PASSWORD=seed -e POSTGRES_DB=shop -p 18132:5432 postgres:16 >/dev/null
echo -n "waiting for postgres"
until docker exec "$NAME" pg_isready -U postgres -d shop >/dev/null 2>&1; do echo -n "."; sleep 1; done
echo " ready on localhost:18132 (db shop, user postgres, password seed)"
