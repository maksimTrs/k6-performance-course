# Every file and its responsibility

All listed paths are included in the ZIP. `node_modules` and scratch run outputs are excluded; selected verification evidence is preserved under `validation/`.

| File | Responsibility |
| --- | --- |
| `.env.example` | Environment variable examples; public local demo credentials only. |
| `.github/workflows/performance.yml` | Local-target CI checks and evidence retention. |
| `.gitignore` | Excludes dependencies, run outputs and credential files. |
| `.k6-version` | Verified k6 runtime baseline. |
| `ARCHITECTURE.md` | Layer boundaries, LLD, runtime behavior and corrections to the proposed design. |
| `FILE_MAP.md` | This exhaustive source/configuration file inventory. |
| `README.md` | Quick start, command reference and supported implementation boundary. |
| `VALIDATION.md` | Executed checks, observed timings and unexecuted integrations. |
| `config/environments/local.json` | Target-specific endpoints, allowed origins, authentication mode and traffic budgets. |
| `config/environments/prod-canary.json` | Target-specific endpoints, allowed origins, authentication mode and traffic budgets. |
| `config/environments/staging.json` | Target-specific endpoints, allowed origins, authentication mode and traffic budgets. |
| `config/suites.json` | Allowlisted suite names mapped to entrypoints. |
| `config/suites/commerce.slo.json` | Commerce latency budgets, error budgets and sample floor. |
| `data/commerce/search-terms.txt` | Line-oriented search fixtures. |
| `data/commerce/users.json` | Synthetic structured reusable user fixtures. |
| `docs/DATA.md` | Data format, allocation, sharding and cleanup contracts. |
| `docs/EXTENDING.md` | Steps to add a suite, auth strategy, workload or protocol. |
| `docs/OBSERVABILITY.md` | Metric semantics, gates and dashboard operation. |
| `infra/compose.yaml` | Optional local demo API, Prometheus and Grafana stack. |
| `infra/distributed/README.md` | Generator ownership, coordinated/independent execution and aggregation. |
| `infra/observability/dashboard.json` | Six-panel Grafana dashboard for the histogram output mode. |
| `infra/observability/datasources.yml` | Grafana Prometheus datasource provisioning. |
| `infra/observability/prometheus.yml` | Local Prometheus configuration. |
| `infra/observability/providers.yml` | Grafana dashboard file provisioning. |
| `package-lock.json` | Exact dependency resolution for npm ci. |
| `package.json` | Development dependencies and executable npm commands. |
| `results/.gitkeep` | Ensures the empty output directory exists after checkout. |
| `src/framework/adapters/k6/K6HttpTransport.ts` | Actual k6 HTTP execution, static tags, timeout and expected statuses. |
| `src/framework/adapters/k6/metrics.ts` | Init-time counter, rate and trend declarations. |
| `src/framework/adapters/k6/runJourney.ts` | Synchronous operation timing, contracts, failures and terminal accounting. |
| `src/framework/adapters/k6/trace.ts` | Per-journey context and per-request propagation headers. |
| `src/framework/config/load.ts` | Init-context target configuration file loading. |
| `src/framework/config/thresholds.ts` | Suite-independent metric and coverage threshold construction. |
| `src/framework/config/types.ts` | Shared configuration, suite and SLO contracts. |
| `src/framework/config/validation.ts` | Runtime validation, endpoint allowlists and configured budgets. |
| `src/framework/config/workloads.ts` | Suite-independent executor generation for five profiles. |
| `src/framework/core/auth/OAuthClientCredentials.ts` | VU-local caching, expiry skew, jitter and acquisition-failure cooldown. |
| `src/framework/core/auth/TokenProvider.ts` | Token contract plus static-token and no-auth strategies. |
| `src/framework/core/errors.ts` | Distinguishes contract, auth and allocation failures. |
| `src/framework/core/http/AuthenticatedClient.ts` | Bearer-auth transport decorator; invalidation without automatic replay. |
| `src/framework/core/http/HttpTransport.ts` | HTTP port, request/response types and safe JSON helpers. |
| `src/framework/data/SharedDataset.ts` | Validated SharedArray data access with explicit allocation policies. |
| `src/framework/data/allocation.ts` | Reusable/exclusive indices and generated transaction keys. |
| `src/framework/data/parsers.ts` | JSON array and newline text parsers. |
| `src/framework/reporting/summary.ts` | Sanitized manifest, expected-gate inventory and native metric summary. |
| `src/suites/commerce/composition.ts` | Injects concrete HTTP/auth dependencies into services and flows. |
| `src/suites/commerce/definition.ts` | Commerce journey mix and static endpoint inventory. |
| `src/suites/commerce/flows/BrowseFlow.ts` | Reusable browse business flow. |
| `src/suites/commerce/flows/CheckoutFlow.ts` | Reusable create-and-verify order business flow. |
| `src/suites/commerce/scenario.ts` | k6 options, init data, health preflight, flow exports and reporting. |
| `src/suites/commerce/services/CatalogService.ts` | Catalog URL/query and response contract. |
| `src/suites/commerce/services/OrderService.ts` | Order create/read, idempotency header and ownership/state contract. |
| `src/suites/commerce/services/models.ts` | User contract, record guard and typed order payload factory. |
| `tests/auth.test.ts` | Caching, short TTL, acquisition failure and no-replay tests. |
| `tests/config.test.ts` | Config guardrails, profile generation, alternate suite and threshold semantics. |
| `tests/data.test.ts` | Reuse, exhaustion, nonoverlapping ranges, text parsing and transaction namespaces. |
| `tests/domain.test.ts` | Business identity, payload/URL contract and malformed-response tests. |
| `tests/reporting.test.ts` | Missing evidence, incomplete work and disabled-threshold failure tests. |
| `tools/evaluate.mjs` | Expected-gate evidence, sample presence and journey completion evaluation. |
| `tools/generate-data.mjs` | Offline deterministic synthetic user fixture creation. |
| `tools/mock-api/server.mjs` | Local OAuth/catalog/order target with failure modes and TTL cleanup. |
| `tools/run.mjs` | Node process wrapper, local defaults, suite registry and durable result verdict. |
| `tools/verify-load.mjs` | Healthy and delayed measured-load integration checks. |
| `tools/verify.mjs` | Healthy smoke and three negative gate integration checks. |
| `tsconfig.json` | Strict standalone TypeScript checking. |
| `validation/evidence/load-delay-0ms/gate.json` | Observed process status and final pass/fail decision. |
| `validation/evidence/load-delay-0ms/manifest.json` | Sanitized run and suite metadata. |
| `validation/evidence/load-delay-0ms/summary.json` | Native k6 metrics and threshold evidence. |
| `validation/evidence/load-delay-650ms/gate.json` | Observed process status and final pass/fail decision. |
| `validation/evidence/load-delay-650ms/manifest.json` | Sanitized run and suite metadata. |
| `validation/evidence/load-delay-650ms/summary.json` | Native k6 metrics and threshold evidence. |
| `validation/evidence/smoke-auth-failure/gate.json` | Observed process status and final pass/fail decision. |
| `validation/evidence/smoke-auth-failure/manifest.json` | Sanitized run and suite metadata. |
| `validation/evidence/smoke-auth-failure/summary.json` | Native k6 metrics and threshold evidence. |
| `validation/evidence/smoke-healthy/gate.json` | Observed process status and final pass/fail decision. |
| `validation/evidence/smoke-healthy/manifest.json` | Sanitized run and suite metadata. |
| `validation/evidence/smoke-healthy/summary.json` | Native k6 metrics and threshold evidence. |
| `validation/evidence/smoke-http-failure/gate.json` | Observed process status and final pass/fail decision. |
| `validation/evidence/smoke-http-failure/manifest.json` | Sanitized run and suite metadata. |
| `validation/evidence/smoke-http-failure/summary.json` | Native k6 metrics and threshold evidence. |
| `validation/evidence/smoke-malformed/gate.json` | Observed process status and final pass/fail decision. |
| `validation/evidence/smoke-malformed/manifest.json` | Sanitized run and suite metadata. |
| `validation/evidence/smoke-malformed/summary.json` | Native k6 metrics and threshold evidence. |
| `validation/verification.json` | Machine-readable integration outcome and mock request counts. |
