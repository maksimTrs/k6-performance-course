# The build agent for Jenkins: Node for the tools, k6 2.4.0 for the runs.
FROM grafana/k6:2.4.0 AS k6
FROM node:20-bookworm-slim
COPY --from=k6 /usr/bin/k6 /usr/local/bin/k6
