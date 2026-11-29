# The stack in one compose file: Grafana, Prometheus, Loki, Tempo, Pyroscope, Alloy

## intro
k6 tells you what the client saw. To see the server we need four kinds of data: metrics, logs, traces and
profiles. Each has its own store, and Grafana reads all four. The whole thing is one compose file in
`stack/observability`. We read the file first, then start it, then check every door.

Open `stack/observability/compose.yaml` and walk through it top to bottom before running anything:
- `alloy` is the one door. k6 and the apps send OpenTelemetry data to ports 4317 and 4318; Alloy passes
  metrics to Prometheus, logs to Loki and traces to Tempo. It also reads every container's log from Docker.
- `prometheus` stores metrics. Three flags matter: `--web.enable-otlp-receiver` (accepts OTLP),
  `--web.enable-remote-write-receiver` (Tempo pushes span metrics), `--enable-feature=exemplar-storage`
  (keeps trace ids next to samples).
- `loki` stores logs, `tempo` stores traces, `pyroscope` stores profiles.
- `grafana` has no login on this box and loads its data sources and dashboards from files.
- The exporters turn things into metrics: `node-exporter` (the machine), `cadvisor` (containers),
  `process-exporter` (single programs such as k6), `postgres-exporter` and `redis-exporter` (SlowShop's stores).
- Every image has a version. `latest` would change the screens under us.

## cmd: cd stack/observability
Everything in this lesson runs from the stack folder.

## cmd: docker compose -p obs up -d
Start all eleven containers in the background; `-p obs` gives the group a fixed name so every later command finds it.

## cmd: docker compose -p obs ps --format "table {{.Service}}\t{{.Status}}"
Eleven services, all `Up`. If one says `Restarting`, read its log with `docker compose -p obs logs <service>`.

## cmd: curl -s localhost:3000/api/health
Grafana answers with its version and `"database": "ok"`.

## cmd: curl -s localhost:9090/-/ready; curl -s localhost:3100/ready; curl -s localhost:3200/ready; curl -s localhost:4040/ready; curl -s localhost:12345/-/ready
Prometheus, Loki, Tempo, Pyroscope and Alloy each say they are ready. Loki and Pyroscope need about 15 seconds after start before they say so.

## cmd: curl -s localhost:9090/api/v1/targets | python3 -c "import json,sys; [print(t['labels']['job'].ljust(20), t['health']) for t in json.load(sys.stdin)['data']['activeTargets']]"
Every scrape job and whether Prometheus can reach it. `slowshop-actuator` is `down` until SlowShop runs; that is expected and nothing else depends on it.

## cmd: curl -s localhost:3000/api/datasources | python3 -c "import json,sys; [print(d['name'].ljust(12), d['type']) for d in json.load(sys.stdin)]"
The four data sources Grafana was given from `grafana/provisioning/datasources/datasources.yaml`.

## cmd: curl -s "localhost:3000/api/search?type=dash-db" | python3 -c "import json,sys; [print(d['title']) for d in json.load(sys.stdin)]"
The six dashboards loaded from `grafana/dashboards/`. They are empty until something sends data; that is the next lesson.

## cmd: python3 tools/check_dashboards.py
Runs every query of every dashboard and lists the panels with no data. Use it whenever a dashboard looks wrong: it tells you if the data is missing or only the picture.

## outro
In the browser open `http://localhost:3000` (dashboards are in the folder "k6 course"), then
`http://localhost:12345/graph` to see Alloy draw its own pipeline, and `http://localhost:9090/targets`.
To stop the stack and keep the data: `docker compose -p obs down`. To also delete the data: add `-v`.
One port per job, one store per signal, one door in. Next we send k6's numbers through that door.
