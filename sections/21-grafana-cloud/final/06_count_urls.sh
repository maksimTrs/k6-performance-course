#!/usr/bin/env bash
# count the distinct `name` tags in k6 JSON output files.
#   ./06_count_urls.sh bad.json good.json
# Each distinct name is (at least) one time series per metric.

# --- keep
# Count the distinct request names per file. Already there, not typed.
for file in "$@"; do
  count="$(grep '"metric":"http_req_duration"' "$file" | grep '"type":"Point"' \
    | sed -E 's/.*"name":"([^"]*)".*/\1/' | sort -u | wc -l | tr -d ' ')"
  echo "$file: $count distinct request names in http_req_duration"
done
