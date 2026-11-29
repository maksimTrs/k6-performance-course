# Capstone brief: is SlowShop ready for the sale?

You are the performance engineer for SlowShop, the shop API used all through this course.
Marketing has planned a one-day sale. Your job is to say, with evidence, whether release
`sale-candidate` can take the expected traffic, to find what stops it, and to leave behind
a test that runs in a pipeline so the answer stays true after the next change.

Target: SlowShop on `http://localhost:8081` (the app under test) plus the shared observability
stack on Grafana `http://localhost:3000`. Nothing else may be load tested.

The "release" is prepared with:

```bash
bash capstone/plant_release.sh        # switches the sale-candidate build's two hidden faults on
```

Do not read that script before you have found the faults yourself.

## 1. What the business expects (the input for your workload model)

Numbers from last year's sale, peak hour:

| What users do | Sessions in the peak hour | Requests in one session |
|---|---|---|
| Browse: product list, open a product, see recommendations | 54,000 | 3 |
| Buy: log in, product list, add to cart, check out, look at "my orders" | 7,200 | 5 |
| Staff dashboard: top-products report (the same report for everybody) | 1,800 | 1 |

- Growth expected this year: 30 percent on every line.
- A push notification goes out at the start of the sale: for about one minute, browse traffic
  is three times the planned peak.
- Users are spread over the 50,000 seeded accounts (`user{n}@example.test`, password `Passw0rd!`).

## 2. Service level objectives (what "ready" means)

| # | Objective | Measured as |
|---|---|---|
| S1 | Browsing is fast | p95 of every browse request under 150 ms at planned peak |
| S2 | Buying is fast enough | p95 of `POST /api/orders` under 400 ms, `GET /api/orders` ("my orders") under 25 ms |
| S3 | The report does not hurt anybody | p95 of the report under 300 ms, p99 under 1500 ms |
| S4 | It works | failed requests under 0.5 percent, checks over 99.5 percent |
| S5 | The test itself is valid | fewer than 1 percent dropped iterations, load generator CPU under 80 percent |
| S6 | It survives the push | during the 3x browse spike: failed requests under 2 percent, and p95 back inside S1 within 60 s after the spike |

The machine-readable copy is `capstone/slos.json`. Thresholds in the scripts must be built from
that file, not typed in twice.

## 3. What you deliver

1. A workload model: arrival rates per journey, derived from the table above, with the arithmetic shown.
2. k6 scripts with test data: three journeys, tagged requests, checks on content, no hard-coded user.
3. Thresholds and a gate: exit code 0 only if every SLO holds; a smoke profile that runs in under 30 seconds.
4. A run you can watch: metrics sent with `--out opentelemetry`, tagged with a unique `testid`, and the
   Grafana panels you used.
5. Two bottlenecks found and fixed: for each one the symptom in k6, the evidence trail on the server,
   the fix, and the before/after numbers at the same load.
6. A pipeline: smoke on every pull request, the load test on a schedule, results kept as artifacts,
   the job fails when the gate fails.
7. A one-page report for a non-technical reader, drafted with AI help and checked by you against the numbers.

Grade yourself with `capstone/CHECKLIST.md`. The reference solution is `sections/25-capstone/final/`;
run it end to end with `bash capstone/run_capstone.sh`.

## 4. Rules

- Open workload model (arrival rates) for anything that represents users arriving.
- Every number in the report must be traceable to a k6 summary file or a query.
- No secrets in the repository. The AI step must work offline (`AI_PROVIDER=fake`).
- Keep verification runs short while you develop (the profiles `smoke` and `short` exist for that);
  run the full profile once for the final numbers.
