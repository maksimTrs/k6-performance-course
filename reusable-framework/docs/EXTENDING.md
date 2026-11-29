# Adding another application suite

1. Add `src/suites/billing/definition.ts` with a suite name, named exported journey functions, weights summing to one, and static endpoint names.
2. Add `services/InvoiceService.ts` implementing paths, payloads and contract validation through `HttpTransport`.
3. Add `flows/CreateInvoiceFlow.ts` for the business sequence. Inject the service through its constructor.
4. Add `data/billing/` fixtures and `config/suites/billing.slo.json`.
5. Add `composition.ts` to wire the transport, chosen token provider, services and flows.
6. Add `scenario.ts` using the common workload builder, threshold builder, journey wrapper, data allocation and summary writer.
7. Register its relative entrypoint under `billing` in `config/suites.json`.
8. Run `SUITE=billing npm run smoke`, then an appropriate measured profile against a target implementing that API.

Use the commerce suite as the exact executable example. The billing names above describe an extension and are not claimed to be included implementations.

## Domain declaration example

```ts
import type { SuiteDefinition } from '../../framework/config/types.ts';
export const suite: SuiteDefinition = {
  name: 'billing',
  journeys: [{ name: 'createInvoice', exec: 'createInvoice', weight: 1 }],
  endpoints: ['create_invoice', 'get_invoice'],
};
```

The shared engine has no commerce journey names. HTTP clients, auth strategies, datasets and flows are independent of executor selection. Unit tests include an alternative billing suite definition to verify this boundary.

## Add an authentication strategy

Implement `TokenProvider`, construct it in the suite composition root, and pass it to `AuthenticatedClient`. For authentication that is not bearer based, introduce an appropriately named request-authenticator interface or a separate transport decorator. Do not pretend mTLS is a token string.

## Add a workload

Extend the `Workload` union, the shared workload builder, config validation and CLI selection together. Add tests for rate units, timing, VU budget, peak rate budget, invalid settings and phase tags. Prefer a declarative profile schema once profile authors differ from framework maintainers.

## Add a protocol

Create a protocol-specific port and adapter. For example, a gRPC port must represent method/service, protobuf loading, metadata and stream lifetime; a browser adapter must represent asynchronous browser contexts and pages. These are not extra `HttpTransport.send()` flags. Keep browser load at a deliberately smaller scale than protocol load, based on measured resource consumption.

The current `runJourney()` is synchronous. An asynchronous protocol or browser suite needs an async-aware runner that awaits completion before recording the outcome. Reusing the synchronous wrapper with unawaited work would create false success and incorrect timings.

## Add observability or deployment

Implement a collector/output integration in the execution environment. Keep metrics naming and cardinality stable. Keep Kubernetes/cloud scheduling outside the service objects. Preserve gate evidence and runtime exit codes regardless of where the generator runs.

For organization-wide reuse, publish `src/framework` as a versioned internal package after its API stabilizes. Keep application suites in their service repositories or in explicit suite packages. The single repository here keeps the reference easy to run while already enforcing that separation in its dependency graph.
