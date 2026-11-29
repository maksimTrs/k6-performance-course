# Validation record

Verified on 20 November 2026, using Linux, Node.js 24.22.3, TypeScript 5.9.3 and k6 1.8.2. This record describes the supplied reference implementation, not application performance at a real deployment scale.

| Verification | Observed outcome |
| --- | --- |
| TypeScript type checking | Passed |
| Unit tests | 19 passed, zero failed |
| Healthy HTTP/OAuth smoke | k6 exit 0; gates passed |
| HTTP success with malformed business responses | k6 exit 99; contract and endpoint-coverage gates failed |
| OAuth rejection | k6 exit 99; auth and journey gates failed |
| HTTP 503 responses | k6 exit 99; HTTP and journey gates failed |
| Healthy arrival-rate load | k6 exit 0; measurement gates passed |
| 650 ms injected API delay | k6 exit 99; endpoint p95 gates failed |

Measured load used 10 total journey starts/second: browse=7, checkout=3. Each measured interval was 30 seconds after a separate warm-up. Tokens had a three-second TTL during load verification to exercise refreshing. Both runs completed without interrupted iterations. The complete native summaries, manifests and gate decisions are included under `validation/evidence/`.

| Endpoint | Healthy p95 | Injected-delay p95 |
| --- | --- | --- |
| search_catalog | 0.87 ms | 651.68 ms |
| create_order | 1.24 ms | 651.59 ms |
| get_order | 0.94 ms | 651.47 ms |

These timings come from a local synthetic API and establish gate behavior only. They do not establish an application's capacity or support a statistically robust p99 claim.

## Not executed

- A two-hour soak or full stress/spike run. Their profile construction is covered by unit tests.
- Docker Compose, Prometheus ingestion, or Grafana rendering; Docker was unavailable in this environment. Configuration and dashboard files are supplied for local integration validation.
- GitHub-hosted Actions execution. The same local commands in the workflow were run here.
- Remote staging/production endpoints, Kubernetes, managed distributed execution, or additional protocols.

Use `npm run verify` and `npm run verify:load` to reproduce the integration checks with port 3000 available. Use the pinned binary and lockfile for comparison. Native TypeScript transpilation does not replace `npm run typecheck`.
