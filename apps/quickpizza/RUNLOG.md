# apps/quickpizza: run log

Build box: Ubuntu 24.04, 16 vCPU, Docker 29.10.0, Docker Compose v5.7.2, k6 v2.4.0. Date: 2026-11-18.
Real commands, real output (lines cut at 200 characters).

## The shared instance and the smoke script

```
$ docker ps --filter name=quickpizza --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}" | grep -E "NAMES|^quickpizza"
NAMES                IMAGE                                     STATUS          PORTS
quickpizza-limited   ghcr.io/grafana/quickpizza-local:latest   Up 2 minutes    3334-3335/tcp, 0.0.0.0:3343->3333/tcp, [::]:3343->3333/tcp
quickpizza           ghcr.io/grafana/quickpizza-local:latest   Up 33 minutes   0.0.0.0:3333->3333/tcp, [::]:3333->3333/tcp, 3334-3335/tcp
exit code: 0
```

```
$ docker inspect quickpizza --format "restart={{.HostConfig.RestartPolicy.Name}} started={{.State.StartedAt}}"
restart=unless-stopped started=2026-11-18T18:48:55.782399457Z
exit code: 0
```

```
$ curl -i -s http://localhost:3333/ready | head -n 1
HTTP/1.1 200 OK
exit code: 0
```

```
$ ./smoke.sh
PASS  200  GET  /ready
PASS  200  GET  /api/quotes (public)
PASS  401  GET  /api/doughs without a token
PASS  200  GET  /api/doughs with the token
PASS  200  POST /api/pizza
PASS  201  POST /api/users (register smoke179502972930490)
PASS  200  POST /api/users/token/login
PASS  201  POST /api/ratings as smoke179502972930490
PASS  503  GET  /api/status/503
ALL PASS
exit code: 0
```

```
$ ./smoke.sh http://localhost:3343
PASS  200  GET  /ready
PASS  200  GET  /api/quotes (public)
PASS  401  GET  /api/doughs without a token
PASS  200  GET  /api/doughs with the token
PASS  200  POST /api/pizza
PASS  201  POST /api/users (register smoke179502972926411)
PASS  200  POST /api/users/token/login
PASS  201  POST /api/ratings as smoke179502972926411
PASS  503  GET  /api/status/503
ALL PASS
exit code: 0
```

```
$ docker compose -p a2-qp --profile limited config --services
quickpizza
quickpizza-limited
exit code: 0
```

```
$ docker inspect quickpizza-limited --format "cpus={{.HostConfig.NanoCpus}} memory={{.HostConfig.Memory}}"
cpus=1000000000 memory=268435456
exit code: 0
```

```
$ docker image inspect ghcr.io/grafana/quickpizza-local:latest --format "{{index .RepoDigests 0}} created={{.Created}}"
ghcr.io/grafana/quickpizza-local@sha256:29dbf276f9d7f82a20c250f8bfcf6e482491118c8a8a6db7cc6fe163e59a9b79 created=2026-09-28T17:42:13.951856574Z
exit code: 0
```

## How the shared instance was started

```
$ docker run -d --name quickpizza --restart unless-stopped -p 3333:3333 ghcr.io/grafana/quickpizza-local:latest
a9221c84fb3fd5b52fb96be3707d7baca666bada9e4a45b0b560ed89d776f00e
$ curl -s -o /dev/null -w '%{http_code}\n' localhost:3333/
200
$ docker logs quickpizza 2>&1 | tail -4
{"time":"2026-11-18T18:48:57.736693262Z","level":"INFO","msg":"Catalog parameters","db":"catalog","fixedPizzas":100,"fixedUsers":200,"fixedRatings":10,"maxPizzas":5000,"maxUsers":5000,"maxRatings":10000}
{"time":"2026-11-18T18:48:57.742919287Z","level":"INFO","msg":"Starting QuickPizza","listenAddress":":3333"}
{"time":"2026-11-18T18:48:57.743146778Z","level":"INFO","msg":"Starting QuickPizza gRPC server","listenAddress":":3334"}
{"time":"2026-11-18T18:48:57.743201243Z","level":"INFO","msg":"Starting QuickPizza gRPC health check server","listenAddress":":3335"}
```

The OpenAPI file in this folder is byte-identical to `~/quickpizza/quickpizza-openapi.yaml` on the box
(`cmp` printed nothing).

## First capacity probe of the capped copy (10-second runs; superseded by the breakpoint runs)

Script: `POST /api/pizza` at a fixed arrival rate (`constant-arrival-rate`, 10 s, 300 pre-allocated VUs),
one JSON line per run printed from `handleSummary`. `reqs` is the achieved request rate, `fail` the share of
failed requests, `med` and `p95` in milliseconds, `dropped` the dropped iterations.

```
# container limited to 0.5 CPU
{"rate":"50","reqs":"50","fail":"0.000","med":"57.2","p95":"101.9","dropped":0}
{"rate":"100","reqs":"81","fail":"0.404","med":"2084.0","p95":"3945.8","dropped":6}
{"rate":"200","reqs":"93","fail":"0.637","med":"2525.0","p95":"4743.1","dropped":790}
{"rate":"300","reqs":"92","fail":"0.745","med":"2766.7","p95":"5099.8","dropped":1854}
{"rate":"400","reqs":"99","fail":"0.760","med":"2580.1","p95":"4386.4","dropped":2638}

# docker update --cpus 1 quickpizza-limited   (not restarted between runs)
{"rate":"100","reqs":"91","fail":"0.054","med":"517.7","p95":"1675.4","dropped":0}
{"rate":"150","reqs":"109","fail":"0.557","med":"2131.3","p95":"3442.9","dropped":175}
{"rate":"200","reqs":"114","fail":"0.611","med":"2125.9","p95":"3563.9","dropped":639}
{"rate":"300","reqs":"106","fail":"0.555","med":"2421.3","p95":"3779.7","dropped":1631}

# the shared, uncapped instance on port 3333 (16 cores, other agents' tests running at the same time)
{"rate":"200","reqs":"198","fail":"0.000","med":"66.5","p95":"125.1","dropped":0}
```

The failed requests were `500` with an empty body. From the container log at that moment:

```
{"time":"2026-11-18T18:53:51.649527672Z","level":"ERROR","msg":"Failed to save recommendation","err":"context canceled","traceID":"e9960d6a1b33d12dd0b7ed8154f51831"}
{"timestamp":"2026-11-18T18:53:51.649555685Z","level":"ERROR","httpRequest":{"url":"http://localhost:3333/api/internal/recommendations","method":"POST","path":"/api/internal/recommendations"},"traceID":"e9960d6a1b33d12dd0b7ed8154f51831","httpResponse":{"status":500,"bytes":0,"elapsed":1147.89479}}
```

The 1-CPU runs above were back to back with no restart, so the 100 req/s line already carries backlog from
earlier runs. The cleaner number is the breakpoint test in `sections/05-test-types/RUNLOG.md` (fresh
container each time).

## curl calls behind API_CHEATSHEET.md

Every example in the cheat sheet was pasted from a real reply on 2026-11-18. The checks that are easy to get
wrong:

```
$ curl -s -w '\n[HTTP %{http_code}]' http://localhost:3333/api/doughs
{"error":"authentication failed"}
[HTTP 401]
$ curl -s -o /dev/null -w '[HTTP %{http_code}]' -H 'Authorization: Bearer abcdef0123456789' http://localhost:3333/api/doughs
[HTTP 200]
$ curl -s -o /dev/null -w '[HTTP %{http_code}]' -X POST -H 'Authorization: abcdef0123456789' -H 'Content-Type: application/json' -d '{}' http://localhost:3333/api/pizza
[HTTP 401]
$ curl -s -w '\n[HTTP %{http_code}]' -X POST -H 'Authorization: Token abcdef0123456789' http://localhost:3333/api/pizza
{"error":"EOF"}
[HTTP 400]
$ curl -s -w '\n[HTTP %{http_code}]' -X POST -H 'Content-Type: application/json' -d '{"username":"default","password":"wrong"}' http://localhost:3333/api/users/token/login
{"token":"abcdef0123456789"}
[HTTP 200]
$ curl -s -w '\n[HTTP %{http_code}]' -X POST -H 'Content-Type: application/json' -d '{"username":"a2b11403","password":"WRONG"}' http://localhost:3333/api/users/token/login
{"error":"authentication failed"}
[HTTP 401]
$ curl -s -w '[HTTP %{http_code}]' -X POST -H 'Authorization: Token 2EbC08dxhXPHvz0M' http://localhost:3333/api/users/token/logout
[HTTP 200]
$ curl -s -o /dev/null -w '[HTTP %{http_code}]' -H 'Authorization: Token 2EbC08dxhXPHvz0M' http://localhost:3333/api/doughs     # after logout
[HTTP 200]
$ curl -s -o /dev/null -w '[HTTP %{http_code}] %{time_total}s' -X POST -H 'Authorization: Token abcdef0123456789' -H 'Content-Type: application/json' -H 'x-delay-record-recommendation: 1s' -d '{}' http://localhost:3333/api/pizza
[HTTP 200] 0.106308s
$ curl -s -o /dev/null -w '[HTTP %{http_code}] %{time_total}s' http://localhost:3333/api/delay/500ms
[HTTP 200] 0.501840s
$ curl -s -i -N -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' --max-time 2 localhost:3333/ws | head -1
HTTP/1.1 101 Switching Protocols
```

## compose.yaml

The name `quickpizza` and port 3333 were already taken on the box by the shared instance, so the default
service was proved with a copy of the file in which only the container name and host port were changed:

```
$ sed -e 's/container_name: quickpizza$/container_name: a2-compose-test/' -e 's/"3333:3333"/"3345:3333"/' compose.yaml > /tmp/a2-compose-test.yaml
$ docker compose -f /tmp/a2-compose-test.yaml -p a2ct up -d quickpizza
 Container a2-compose-test Starting
 Container a2-compose-test Started
$ ./smoke.sh http://localhost:3345 | tail -1
ALL PASS
$ docker compose -f /tmp/a2-compose-test.yaml -p a2ct down
 Network a2ct_default Removed
```

The `limited` profile runs unchanged on the box as `quickpizza-limited` (port 3343), started with
`docker compose -p a2-qp --profile limited up -d quickpizza-limited`.
