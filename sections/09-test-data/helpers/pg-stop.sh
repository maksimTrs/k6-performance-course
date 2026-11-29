#!/usr/bin/env bash
# Removes the throwaway seeding database and all its data.
NAME="${SEED_PG_NAME:-k6course-seed-pg}"
docker rm -f "$NAME" >/dev/null 2>&1 && echo "$NAME removed"
