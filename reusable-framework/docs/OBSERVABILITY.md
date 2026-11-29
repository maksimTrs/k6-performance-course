# Metrics, gates, and observability

## Metric semantics

| Metric | Meaning |
| --- | --- |
| `http_reqs` | Physical HTTP requests, including separately tagged auth/control traffic |
| `http_req_duration` | k6 request duration; excludes DNS/connection establishment from this particular duration metric |
| `http_req_failed` | Protocol/expected-status failure, using the request-specific expected status |
| `journey_started` / `journey_completed` | Operation starts and terminal outcomes; completed includes failed operations |
| `journey_duration` | Whole synchronous flow wall-clock time, including token acquisition, parsing, and failure paths |
| `journey_failed` | Fraction of recorded terminal journeys that failed |
| `auth_attempts` / `auth_failures` | Token-acquisition attempts and failures; cache hits are not acquisition attempts |
| `harness_errors` | Unexpected execution errors caught by the journey boundary |
| `data_exhausted` | Exclusive fixture exhaustion |
| `dropped_iterations` | Scheduled arrivals that k6 could not start |
| `checks` | Semantic business-contract outcomes |

The HTTP adapter explicitly requests text only where service validation needs it. Request bodies and complete response payloads are not written to logs. Static `name`/`endpoint` labels replace dynamic names and raw `url` is omitted from system tags. A run ID is deliberately included for run isolation; retention and concurrent-run volume determine its storage cost.

Threshold filters use `phase:measure`. Health preflight is `phase:control`; warm-up is `phase:warmup`. Warm-up's network traffic still reaches the target, but its samples do not enter measurement SLOs. Authentication has `kind:auth`, separate from the `kind:api` HTTP failure gate.

The post-run evaluator reads the manifest's expected threshold metrics. Disabling native thresholds cannot silently create a pass: missing gate evidence makes the result fail/inconclusive. It also compares started and completed journeys. The CLI process exit code remains authoritative for runtime errors and threshold failures.

## Local dashboard

The Docker configuration is a local integration example; see `VALIDATION.md` for execution coverage.

```sh
docker compose -f infra/compose.yaml up -d
PROMETHEUS_RW=true K6_PROMETHEUS_RW_SERVER_URL=http://127.0.0.1:9090/api/v1/write K6_PROMETHEUS_RW_TREND_AS_NATIVE_HISTOGRAM=true npm run load
```

Open Grafana at `http://127.0.0.1:3001` and select the "Reusable performance framework" dashboard and run ID. Prometheus is at `http://127.0.0.1:9090`. Ports are bound to loopback; this example is not a hardened shared observability deployment. Do not start the Node mock separately when the Compose demo API occupies the same port.

The output is named `experimental-prometheus-rw` on the tested baseline. Pin and revalidate experimental integrations. Native histograms permit aggregation of distributions across generators. The dashboard assumes that histogram option is enabled. Its short windows are intended for the short local demonstration, not long-term production alerting.

Do not average p95/p99 values across machines or runs. Do not average per-generator failure percentages unless denominators are accounted for. Aggregate compatible histogram distributions for percentiles and sum numerator/denominator counts for rates. Align run ID, phase, endpoint, timestamps and histogram configuration before aggregation.

Client-only metrics cannot diagnose all server bottlenecks. Add the target's queue depth, saturation, database pool wait, cache hit rate, garbage collection, autoscaling and dependency metrics. Monitor the generator as well. The included dashboard does not invent those application-specific sources.
