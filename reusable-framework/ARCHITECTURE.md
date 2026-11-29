# Reusable performance framework: architecture and file organization

## Design decision

Use **a small shared framework plus application-specific suites**. Reuse configuration, data allocation, transport adapters, authentication, telemetry, workload generation, and reporting. Keep endpoint contracts, payloads, user journeys, and suite-specific SLOs with the application suite.

Object orientation is useful where objects own state or behavior: token providers, transports, services, and flows. Pure functions are clearer for workload construction, thresholds, parsing, and identifiers. A directory full of singleton and abstract-base classes does not establish production quality.

This implementation uses k6 as the load generator. Node.js runs development tools and the execution wrapper. They are different runtimes. k6 does not execute Node's filesystem, child-process, or npm runtime APIs simply because the source is TypeScript.

## Repository map

```text
perf-framework/
  config/
    environments/          local, staging, prod-canary JSON
    suites/                application-owned SLO JSON
    suites.json            approved suite entrypoints
  data/
    commerce/              users.json and search-terms.txt
  src/
    framework/
      config/              types, validation, loading, workloads, thresholds
      core/
        http/              transport interface and auth decorator
        auth/              token-provider interface and implementations
        errors.ts          classified framework errors
      adapters/k6/         actual HTTP calls, metrics, journey wrapper, tracing headers
      data/                SharedDataset, parsers, allocation policies
      reporting/           sanitized summaries and manifests
    suites/
      commerce/
        definition.ts      journeys, weights, endpoint names
        composition.ts     dependency construction and injection
        scenario.ts        k6 entrypoint and lifecycle exports
        services/          CatalogService, OrderService, domain models
        flows/             BrowseFlow, CheckoutFlow
  tools/
    run.mjs                local process runner and artifact handling
    evaluate.mjs           post-run completeness checks
    generate-data.mjs      deterministic synthetic fixture generation
    verify*.mjs            positive and negative integration verification
    mock-api/              runnable local target
  infra/
    compose.yaml           local target, Prometheus, Grafana
    observability/         provisioning and dashboard
    distributed/           scaling and partitioning design
  tests/                   framework and contract unit tests
  .github/workflows/       CI verification and artifact retention
  results/                 generated evidence, excluded from source control
```

`FILE_MAP.md` lists every actual file. There are no hidden framework files needed to run the local example.

## Dependency direction

```mermaid
flowchart TD
  R["Execution wrapper / CI"] --> E["Suite scenario"]
  D["Suite definition + target + SLOs"] --> E
  E --> W["Workload and gate builders"]
  E --> F["Application flows"]
  A["Data allocation"] --> E
  F --> S["Service objects"]
  S --> P["HttpTransport interface"]
  P --> H["Authentication decorator"]
  H --> T["k6 HTTP adapter"]
  H --> O["Token provider"]
  T --> U["System under test"]
  T --> M["k6 metrics and outputs"]
```

The composition root constructs a dependency graph. Services do not instantiate concrete clients or fetch their own configuration. The same service object can receive a fake transport for a fast unit test or the k6 adapter for an actual run.

## Object and function responsibilities

| Component | Owns | Does not own |
| --- | --- | --- |
| `SuiteDefinition` | Journey names, exported functions, weights, expected endpoints | HTTP implementation |
| `buildConfig()` | Validated immutable settings, allowlisted origins, target budgets | Secret discovery or network calls |
| `createWorkload()` | k6 executors and timing from profile + suite definition | Business steps |
| `createThresholds()` | SLO and evidence gates from suite metadata | Request generation |
| `HttpTransport` | Minimal request/response contract | Authentication policy |
| `K6HttpTransport` | k6 HTTP invocation, timeout, expected status, static metric tags | Response business semantics |
| `AuthenticatedClient` | Add a token and invalidate on 401 | Replay of failed writes |
| `TokenProvider` | Authentication contract | HTTP endpoint business rules |
| `OAuthClientCredentials` | VU-local token cache, expiry, refresh jitter, failure cooldown | Shared mutable token state across VUs |
| `SharedDataset<T>` | Shared immutable fixture storage and checked access | Distributed locks |
| `CatalogService` / `OrderService` | Paths, request shape, response contracts | Workload scheduling |
| `BrowseFlow` / `CheckoutFlow` | Business-step order | k6 executors or thresholds |
| `runJourney()` | Whole-journey duration, outcomes, completion and error metrics | Application-specific assertions |
| `writeSummary()` | Public run metadata and k6 summary | Secrets or verdict replacement |
| `run.mjs` | Process execution, output directory, exit-code preservation | A second load-generation engine |

## How a checkout executes

1. k6 starts an iteration according to the selected executor.
2. The scenario selects a reusable user fixture and creates a run/scenario/iteration transaction key.
3. `runJourney()` records the start, resets trace context, and starts a wall-clock timer.
4. `CheckoutFlow` calls `OrderService.create()`.
5. `AuthenticatedClient` obtains a token from the provider; cached tokens avoid repeated token requests.
6. The k6 adapter sends the actual request with static endpoint/name tags and the idempotency key.
7. The service validates status and the response contract at runtime; a TypeScript cast is not validation.
8. The flow retrieves the created order and verifies its ID, owner, and state.
9. The journey wrapper records exactly one completed outcome and the elapsed duration, including failures.
10. k6 evaluates thresholds. The wrapper also checks that started journeys completed and expected gate evidence exists.

The sample checks synchronous creation followed by immediate read. For eventually consistent APIs, add an explicit bounded poll step in the flow, with a deadline and distinct polling metrics. Keep that latency inside the journey duration. Do not hide eventual consistency with arbitrary sleeps in a generic client.

## What belongs in the shared framework

### Configuration

JSON contains target endpoints, allowlisted origins, timeouts, workload budgets, and application SLOs. Secrets are injected through the environment. Objects are validated in init context. `Object.freeze` prevents accidental mutation of scalar config values; the framework never promises that a TypeScript `readonly` qualifier validates external JSON.

Profile definitions live in one shared `workloads.ts` file. They are separate from scenarios and can later be moved into validated JSON when operational teams need to edit them without a code release. The example uses deliberately short default load durations. Actual experiment length and load magnitude must come from workload evidence and the system's operating envelope.

### Workload modeling

The suite declares a mix; the framework turns it into separate arrival-rate scenarios. Integer rounding is explicit: each journey except the last receives its floored weighted rate, and the last receives the remainder. The builder rejects a rate too small to allocate at least one iteration/second to every journey. Inspect generated rates when exact fractional mixes matter.

The commerce suite uses 70% browse and 30% checkout. One browse iteration makes one API request; one checkout makes two. At 10 journey starts/sec the expected healthy API rate is approximately 13 requests/sec, plus token requests. Retries, branching, failures and polling change this relationship.

Warm-up is a separate phase. Load and soak use steady arrival rates after warm-up. Stress and spike use rising arrival rates. Their p95/p99 gates summarize the whole measured profile; they do not identify the precise breaking point. Analyze stage-aligned time series for capacity and recovery findings.

Use an estimate such as `VUs ≈ arrival rate × journey duration in seconds`, plus variability headroom, to plan preallocation. Validate the estimate experimentally. This is an approximation for resource planning, not a latency or throughput guarantee. Monitor generator CPU, memory, network, and dropped iterations. No unbounded `maxVUs` escalation is hidden in this framework.

### Data

- Reusable immutable fixture: search terms, product SKUs, or users whose use is safe to share. Explicit wraparound is appropriate.
- Exclusive fixture: allocate a disjoint range, then fail on exhaustion. Do not wrap.
- Generated transaction: derive a stable run/shard/scenario/iteration key. This keeps independent operations distinct and retries of the same operation identifiable.
- Mutable exclusive resource across machines: use an external lease service or disjoint pre-provisioned pools. A JavaScript class cannot supply cluster-wide coordination.

A `SharedArray` shares backing data inside a k6 process and returns an element copy when accessed. It is neither a zero-copy object pool nor a mutable cross-VU queue. Multiple machines still need their own fixture distribution and coordination.

### Authentication

Token providers are replaceable strategies. The supplied implementation supports client credentials, static bearer tokens, and no authentication. Client-credentials state is local to each VU, with a fractional expiry skew that works for short token lifetimes. Subsequent refreshes have jitter; first authentication is not automatically staggered. Large first-login bursts need a measured ramp, pre-provisioned credentials, or a dedicated identity workload.

mTLS belongs in transport TLS options and certificate provisioning, not in a bearer-token subclass. End-user login/session authentication belongs in a separate strategy with a realistic credential/session model. Neither is implemented by naming a class `IAuthStrategy`.

### HTTP and retries

Keep the transport interface small. Expose any additional protocol feature only when a real suite requires it. Authentication is an actual decorator implementing the same interface. The default client never retries; this preserves evidence and avoids multiplying requests behind the test author's back.

When modeling an application that retries, implement a separate explicit policy with an attempt limit, total deadline, backoff/jitter, allowed statuses, and separate logical-operation versus physical-attempt metrics. Replay writes only when the target's idempotency contract is known. Sending an `Idempotency-Key` header alone does not guarantee server-side idempotency.

### Observability

Built-in HTTP metrics describe physical requests. Custom journey metrics describe user operations, including authentication wait and client-side processing. These are different measurements. A create-order request duration must not be mislabeled as end-to-end checkout latency.

Static request `name` and `endpoint` tags, plus exclusion of raw URL tags, keep dynamic IDs out of metric labels. Trace IDs, user IDs and order IDs are never metric tags. A run ID and a bounded generator identity are included for isolation; their retention/cardinality still requires operational budgeting.

W3C `traceparent` and a correlation header are propagated. The adapter does not export client spans or create an entire tracing platform. The service must participate in tracing for downstream traces to exist.

### Results and gates

A passing HTTP status is not enough. The framework separately evaluates protocol failure, business checks, journey failure, endpoint presence, minimum samples, auth failures, data exhaustion, harness exceptions, dropped iterations and completion evidence.

Smoke validates connectivity and contracts; it intentionally has no tail-latency thresholds. The measurement sample floor is 50 per journey/endpoint in this example. That is an evidence floor, not proof of a statistically stable p99. Meaningful tail conclusions require larger runs, comparable conditions, and repeated measurements.

The included business check gate is strict (`rate==1`), so one semantic failure rejects the run even though the journey failure budget is separately reported. Change this policy deliberately if the application permits a nonzero semantic failure rate; never let a boolean return value silently skip recording the failure.

## Corrections to the original blueprint

| Original idea | Required correction |
| --- | --- |
| Singleton means one object for the entire test | k6 has isolated VU runtimes; local singleton state is not global shared state |
| SharedArray is zero-copy and thread-safe mutable storage | Shared backing storage is immutable; individual elements are copied on access |
| Modulo indexing guarantees unique records | It explicitly reuses records; exclusive pools must stop or lease on exhaustion |
| Arrival rate equals RPS | It counts iteration starts; journey request counts determine API traffic |
| An endpoint tag alone prevents cardinality growth | Normalize `name` and decide whether to disable raw URL tags |
| Correlation ID means distributed tracing | Standard context propagation and instrumented services are also needed |
| HTTP status and nonempty body are sufficient | Validate required fields and business relationships; legitimate empty responses exist |
| A check failure automatically fails CI | Attach thresholds and preserve nonzero process exit status |
| A create-request Trend is business processing duration | Define and measure the whole business operation separately |
| Automatic retries always improve the harness | They can mask errors, amplify traffic and replay writes |
| Webpack is mandatory for TypeScript | Native TypeScript execution exists; run a separate type checker |
| Declaring `soak` in a union implements soak | A real executor profile must exist and be validated |

## Scale and extension boundaries

This architecture is appropriate for a reusable framework in a small team or a large organization. Production suitability additionally depends on representative traffic, service-specific contracts, credential isolation, statistical discipline, generator capacity, observability, and operational ownership. There is no universal "FAANG-certified" folder layout.

A Kubernetes operator or managed execution service should schedule load-generator processes. Keep Kubernetes clients and cloud SDKs out of the k6 hot path. Infrastructure owns worker placement, resources, network reachability, secret mounts, synchronized starts, and shutdown. The shared framework owns test behavior and evidence. See `infra/distributed/README.md` for the exact boundary and aggregation rules.

Browser, gRPC and WebSocket clients should get separate interfaces and adapters. A browser page, a bidirectional stream, and a synchronous HTTP response have different lifecycles and resource models. They can share configuration, run identity, data contracts and reporting concepts without being forced through `HttpTransport`.

## Primary references

The implementation is pinned and tested on k6 1.8.2; live documentation may describe newer versions. Revalidate before changing the runtime or experimental outputs.

- [k6 lifecycle and VU isolation](https://grafana.com/docs/k6/latest/using-k6/test-lifecycle/)
- [Native TypeScript and type-checking limitations](https://grafana.com/docs/k6/latest/using-k6/javascript-typescript-compatibility-mode/)
- [SharedArray behavior](https://grafana.com/docs/k6/latest/javascript-api/k6-data/sharedarray/)
- [Execution identifiers and distributed iteration uniqueness](https://grafana.com/docs/k6/latest/javascript-api/k6-execution/)
- [Arrival-rate VU allocation](https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/arrival-rate-vu-allocation/)
- [Metric tags and URL grouping](https://grafana.com/docs/k6/latest/using-k6/tags-and-groups/)
- [Checks](https://grafana.com/docs/k6/latest/using-k6/checks/) and [thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/)
- [Prometheus remote write and aggregation](https://grafana.com/docs/k6/latest/results-output/real-time/prometheus-remote-write/)
- [Distributed k6](https://grafana.com/docs/k6/latest/set-up/set-up-distributed-k6/)
- [Load-generator resource planning](https://grafana.com/docs/k6/latest/testing-guides/running-large-tests/)
- [W3C Trace Context](https://www.w3.org/TR/trace-context/)
