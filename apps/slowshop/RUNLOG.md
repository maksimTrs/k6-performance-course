# SlowShop run log

Real commands and real output, from the course build box on 2026-11-18. k6 v2.4.0, Java 21.0.13, Maven 3.8.7,
Docker Compose v5.7.2.

## Build and start

```
$ docker compose -p slowshop up -d --build
 Image slowshop:local Built
 Image slowshop-supplier:local Built
 Container slowshop-postgres-1 Healthy
 Container slowshop-redis-1 Healthy
 Container slowshop-app-1 Started
$ curl localhost:8081/health
{"status":"ok"}
$ docker compose -p slowshop logs app | grep Seeded
c.slowshop.seed.Seeder - Seeded {users=50000, products=10000, reviews=30000, orders=200000, orderItems=400000, tookMs=4983}
```

A redeploy of only the app (`docker compose -p slowshop up -d` after a build) took 8 to 11 seconds from
`Recreate` to a healthy `/health`.

## Maven tests

```
$ mvn -B test
[INFO] Tests run: 3, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.318 s -- in com.slowshop.JwtServiceTest
[INFO] Tests run: 3, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.137 s -- in com.slowshop.RateLimitFilterTest
[INFO] Tests run: 3, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 0.017 s -- in com.slowshop.FaultRegistryTest
[INFO] Tests run: 10, Failures: 0, Errors: 0, Skipped: 0, Time elapsed: 8.807 s -- in com.slowshop.SlowShopIntegrationTest
[INFO] Tests run: 19, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```

## API smoke test (curl)

```
POST /api/users                          {"id":50001,"email":"smoke200@example.test","name":"Smoke"} [201]
POST /api/auth/login                     token eyJhbGciOiJIUzI1NiIsInR5cCI6Ik...
GET  /api/products?page=1&size=2&category=home   {"items":[{"id":8,"name":"Urban Lamp 8","price":69.76,"category":"home","stock":100175,"rating":3.7,"reviewCount":3},...],"page":1,"size":2,"total":1250} [200]
GET  /api/products/42                    {"id":42,"name":"Compact Headphones 42","price":284.01,...,"reviews":[...]} [200]
GET  /api/products/42/recommendations    [{"id":426,"name":"Bold Mug 426",...}, ...5 products] [200]
POST /api/cart/items {productId:42,qty:2} {"items":[{"productId":42,...,"qty":2,"lineTotal":568.02}],"total":568.02} [201]
DELETE /api/cart/items/43                [204]
GET  /api/cart                           {"items":[...],"total":568.02} [200]
POST /api/orders {}                      {"id":200001,"status":"PAID","total":568.02} [201]
GET  /api/orders/200001                  {"id":200001,"status":"PAID","total":568.02,"createdAt":"...","items":[...]} [200]
GET  /api/orders?page=1                  {"items":[{"id":200001,...},{"id":85883,...},...]} [200]
POST /api/orders {} (empty cart)         {"error":"cart is empty","status":400} [400]
POST /api/products/42/reviews            {"id":30001,"userId":7,"rating":5,"text":"ok","createdAt":"..."} [201]
GET  /api/cart (no token)                {"error":"missing bearer token","status":401} [401]
GET  /api/reports/top-products?days=30   X-Cache: MISS, {"days":30,"generatedAt":"...","items":[...10]} [200]
GET  /admin/faults                       {"n_plus_one":false,"missing_index":false,...all nine false} [200]
PUT  /admin/faults/n_plus_one true       {"name":"n_plus_one","enabled":true,"faults":{...}} [200]
PUT  /admin/faults/nope                  {"error":"fault 'nope' not found","status":404} [404]
GET  localhost:8082/admin/slow           {"enabled":false,"requests":1}
```

## Browser smoke test (k6 browser module, headless Chromium)

```
$ K6_BROWSER_HEADLESS=true k6 run --quiet perf/browser_smoke.js
    ✓ 'rate==1.0' rate=100.00%
    ✓ product list shows 12 cards
    ✓ item added
    ✓ cart has one row
    ✓ order number is shown
    browser_http_req_failed.....: 0.00%  0 out of 23
```

## Telemetry (agents on, course observability stack running)

```
One request sent with a traceparent header, then read back from Tempo by that trace id:
supplier | GET /supplier/recommendations/
slowshop | SELECT slowshop
slowshop | SELECT slowshop.products
slowshop | GET
slowshop | GET /api/products/{id}/recommendations

Pyroscope service names:    {"names":["pyroscope", "slowshop", "supplier"]}
Prometheus jobs:            ... "k6-course/slowshop","k6-course/supplier", ... "slowshop-actuator" ...
Loki:                       streams with service_name="slowshop" present
```

The app was also started with both agents on while nothing listened on 4317: it started and served requests.

## Fault measurements

`BASE_URL=http://localhost:28081 ./perf/measure_faults.sh` against a private instance. Full output is in
`perf/results.log`, the table is in `FAULTS.md`.

## Things that went wrong on the way (kept for the pilot)

- The first `memory_leak` design let the JVM limp on after OutOfMemoryError. The app stopped answering,
  including `/admin`, and needed a manual restart. It now exits on OutOfMemoryError and Docker restarts it.
- The first measurement ran on the shared instance while other people were switching faults on it, so the
  `lock_contention` and `cache_stampede` numbers were wrong. Measurements moved to a private instance.
- The JDK HTTP server in the supplier stub added about 40 ms to every answer (Nagle plus delayed ACK).
  Fixed with `-Dsun.net.httpserver.nodelay=true`.
- Cached reports written before `cache_stampede` was switched on kept their 60-second expiry, so the fault
  did nothing for up to a minute. Switching the fault now clears the report cache.
