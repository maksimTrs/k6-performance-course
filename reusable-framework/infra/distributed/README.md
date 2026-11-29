# Load generators and distributed execution

k6 is the generator. The framework supplies the script, data, configuration and gates. Do not add a custom `LoadGenerator` class that attempts to reimplement VU scheduling, connection pooling or rate control in TypeScript.

## Ownership

| Concern | Owner |
| --- | --- |
| VUs, executors, connection reuse, physical request timing | k6 runtime |
| Flow logic, data policy, auth, contract checks | Shared framework + suite |
| Worker machines/pods, CPU/memory, network placement | Infrastructure scheduler |
| Global arrival target and mix | Experiment definition |
| Segment assignment and synchronized start | Distributed controller |
| Secret/fixture distribution | Deployment/provisioning pipeline |
| Global metric aggregation and release decision | Metrics backend / coordinator |

A single process is the default. Measure its resource use and verify achieved arrival rate before introducing more machines. More workers do not repair an inaccurate workload or create representative data.

## Two valid scaling models

### Coordinated execution segments

Use a supported coordinator such as k6 Operator or a managed k6 execution service. Distribute one versioned suite and consistent fixtures. Configure the global workload once and let coordinated segments divide it. Do not independently multiply the full intended rate on every worker.

`iterationInTest` is unique within a scenario across coordinated segments, but values can have gaps. Different scenarios need separate data partitions. SharedArray remains process-local backing storage, not a cluster memory service.

Lifecycle setup and cleanup in multi-process deployments must be designed for the actual controller's invocation behavior. Provision target data before starting the fleet and make any repeated initialization idempotent. Avoid assuming one globally mutable setup object.

### Independent generators

When intentionally running independent k6 processes, explicitly allocate each worker's local arrival rate and fixture partition. Use a shared run identity, distinct shard identities, and separate output paths. The total target is the sum of worker targets. Iteration counters restart independently, so a shard namespace or external allocation is required.

The supplied local runner writes one directory per RUN_ID and refuses duplicates. It is intentionally not a distributed coordinator. A real distributed wrapper must add per-worker paths and a global completion manifest instead of racing multiple workers into that directory.

## Global result rules

Require an expected-worker manifest, runtime exit codes, complete artifact delivery, sufficient samples, dropped-arrival analysis, and one coordinated verdict. Missing workers make a run incomplete. Independent local summary files cannot be combined by averaging percentiles. Use compatible native histograms or a backend with distributed aggregation support.

Per-worker thresholds are local measurements; they do not automatically become a global p99 or error budget. Choose deliberately whether a release requires every worker to pass (a conservative policy) or a correctly aggregated global SLO. Keep regional/worker results visible even when the global aggregate passes.

The checked-in Compose stack is local only. This repository does not contain an unvalidated Kubernetes manifest pretending to deliver global orchestration. Deployment needs your cluster/controller version, network layout, secret system, resource limits and aggregation contract.

References: [Distributed k6](https://grafana.com/docs/k6/latest/set-up/set-up-distributed-k6/) and [large-test planning](https://grafana.com/docs/k6/latest/testing-guides/running-large-tests/).
