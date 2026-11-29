# QuickPizza: the first application under test

QuickPizza is the official k6 demo app (github.com/grafana/quickpizza, Apache-2.0). It is one small Go
program: a web page that suggests a pizza, and the REST API behind it. Sections 2 to 12 test it.

Everything here was run on the course build box (Ubuntu 24.04, Docker 29.10, k6 v2.4.0) on 2026-11-18.
The real commands and output are in `RUNLOG.md`.

## Run it

Pick one. Both give you `http://localhost:3333`.

```bash
# A. one command, no files
docker run -d --name quickpizza --restart unless-stopped -p 3333:3333 ghcr.io/grafana/quickpizza-local:latest

# B. the compose file in this folder
cd apps/quickpizza
docker compose up -d
```

Check it:

```bash
curl -i http://localhost:3333/ready      # HTTP/1.1 200 OK, empty body
./smoke.sh                               # nine API calls, prints PASS or FAIL for each
```

Open `http://localhost:3333` in a browser, press **Pizza, Please!** and you have used the endpoint the
course tests most: `POST /api/pizza`.

Stop and remove:

```bash
docker rm -f quickpizza          # if you used A
docker compose down              # if you used B
```

QuickPizza keeps its data in an in-memory SQLite database. Restarting the container resets users,
ratings and saved pizzas. That is useful: a restart gives every test run the same starting point.

## The one-CPU copy (stress and breakpoint lessons)

```bash
docker compose --profile limited up -d        # adds http://localhost:3343, capped at 1 CPU / 256 MB
docker compose --profile limited down
```

Why a second copy: stress and breakpoint tests are meant to hurt the target. This copy can be overloaded and
restarted without disturbing whatever else is using port 3333, it logs errors only, and the CPU cap makes
saturation visible in `docker stats` (it sits at 100 % at the limit).

Where it breaks, measured on the build box with `sections/05-test-types/final/05_breakpoint.js`
(`POST /api/pizza`, ramp from 10 to 310 requests per second, abort at 1 % errors or p95 above 1 s):

| CPU cap | Rate when the test aborted |
|---|---|
| 1 | 110 and 130 req/s (two runs) |
| 2 | 130 and 142 req/s (two runs) |
| 4 | 122 req/s |
| none (16 cores) | 138 req/s |

So the limit of the pizza endpoint is about 110 to 140 requests per second and extra CPU does not move it.
The container never used much more than one core. The errors are `500` with an empty body, and the log
names the failing step: `Storing recommendation in catalog` and `Failed to save recommendation ... context
canceled`. The request waited too long for the pizza to be saved and was given up on. Below one core the CPU
does become the limit: capped at 0.5 CPU the same endpoint failed 40 % of requests at 100 req/s.
Details: `RUNLOG.md` here and `sections/05-test-types/RUNLOG.md`.

## Ports

| Port | What |
|---|---|
| 3333 | web page + REST API + `/metrics` (published) |
| 3334 | gRPC service (inside the container; publish with `-p 3334:3334` when a lesson needs it) |
| 3335 | gRPC health check |
| 3343 | the one-CPU copy (compose profile `limited`) |

## Useful environment variables

All optional. Set them with `-e NAME=value` on `docker run` or under `environment:` in compose.
Taken from the QuickPizza README and `docs/` on 2026-11-18.

| Variable | Effect |
|---|---|
| `QUICKPIZZA_LOG_LEVEL` | `debug`, `info`, `warn`, `error`. Default `info` logs every request. |
| `QUICKPIZZA_DELAY_RECOMMENDATIONS_API_PIZZA_POST` | Go duration (`500ms`, `2s`). Adds a delay to `POST /api/pizza`. |
| `QUICKPIZZA_DELAY_COPY_API_QUOTES` | Same for `GET /api/quotes`. |
| `QUICKPIZZA_FAIL_RATE_RECOMMENDATIONS_API_PIZZA_POST` | Number 0-100. That percentage of pizza requests fail. |
| `QUICKPIZZA_DB` | A Postgres connection string. Without it, in-memory SQLite. |
| `QUICKPIZZA_OTLP_ENDPOINT`, `QUICKPIZZA_PYROSCOPE_ENDPOINT` | Send traces and profiles (observability sections). |

Faults can also be injected per request with headers, no restart needed (see `API_CHEATSHEET.md`).

## Files

| File | What |
|---|---|
| `compose.yaml` | the app, plus the one-CPU copy behind the `limited` profile |
| `API_CHEATSHEET.md` | every endpoint the course uses, with real requests and real replies |
| `quickpizza-openapi.yaml` | the API contract, copied unchanged from the QuickPizza repository |
| `smoke.sh` | nine curl calls that prove the app answers the way the cheat sheet says |
| `RUNLOG.md` | commands and output from the build box |

## Rules for the course

- Test the local copy only. `quickpizza.grafana.com` exists, and it is not ours to load.
- The OpenAPI file lists two servers. We always use `http://localhost:3333`.
