# Data formats and allocation

| Need | Location / format | Reader | Ownership |
| --- | --- | --- | --- |
| Environment settings | `config/environments/*.json` | Config loader + validation | Framework/operator |
| SLO values | `config/suites/commerce.slo.json` | Suite init + SLO validation | Application team |
| Users / structured fixtures | `data/commerce/users.json` | `SharedDataset` + JSON array parser + `isUser` | Suite |
| Search terms / line lists | `data/commerce/search-terms.txt` | `SharedDataset` + `textLines` | Suite |
| Request bodies | `services/models.ts` | Typed payload factory | Suite |
| Credentials | Environment or secret injection | Auth construction | Deployment |
| Output data | `results/<run-id>/*.json` | Reporting and post-run evaluation | Execution wrapper |

The text parser trims lines, supports LF and CRLF, and ignores blank lines and `#` comments. JSON fixtures must be nonempty arrays and every record must pass a runtime guard. Use `.json` for nested records and `.txt` for one scalar value per line.

CSV is a useful interchange format, but is not parsed in the hot path here. Convert it offline with a real CSV parser, preserving quoted commas, newlines, encoding and null conventions. Do not use `line.split(',')` as a general CSV parser. Normalize large externally supplied datasets into approved fixture files before a run.

## Reusable fixtures

`dataset.reusable(iteration)` wraps intentionally. This is suitable for immutable catalog terms or demonstration user IDs. It is inappropriate for credentials with session exclusivity, inventory items with single-use state, or other mutually exclusive resources. The sample mock accepts shared user IDs; a real application may require exclusive users instead.

## Exclusive fixtures

`dataset.unique(iteration, offset, length)` provides a checked partition. It throws `DataExhaustedError` at the boundary, which the journey wrapper records and the gates reject. For two scenarios sharing 1000 records, allocate `[0,500)` and `[500,1000)` explicitly. Their iteration counters are independent.

`iterationInTest` is scenario-specific, even in a coordinated distributed test. Distributed sequences can have gaps. Plan for the largest assigned index or distribute explicit shards; do not assume exactly N records always suffice for N total completed iterations.

Across unrelated k6 processes, iteration counters restart. Give each independent generator its own fixture shard/range and `SHARD_ID`. SharedArray does not coordinate them. If records must be dynamically borrowed and returned, implement a lease service with owner, TTL, renewal, release and abandoned-lease cleanup, outside this repository's local allocator.

## Generated transactions

`businessKey(run, shard, scenario, iteration)` namespaces an operation. The same logical operation should retain its key if a future explicit retry policy is added. A separate operation needs another key. The sample API demonstrates server-side idempotency and rejects conflicting payload reuse.

`npm run data:generate -- 10000` creates deterministic synthetic users. It does not create users in a real target. Seed/provision them in a separate setup pipeline before traffic starts. Never use production personal data as default fixtures.

## Cleanup

The demo API expires orders and idempotency records after five minutes and expired tokens on a periodic timer. This supports long local runs without unbounded accumulation. Production cleanup must be an independently scheduled, run-scoped operation, or use target-side TTLs. A killed generator cannot guarantee `teardown()` execution, and teardown does not receive all VU mutations as a shared object.
