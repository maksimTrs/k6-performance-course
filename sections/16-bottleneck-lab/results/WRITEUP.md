# Bottleneck lab: before and after

### cache_stampede
Change: 60 s TTL and one recompute per expiry (lock)
Response times: name:GET /api/reports/top-products

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 40.0 | 2.1 | 115.9 | 0.00 | 0 |
| after | 40.0 | 1.9 | 2.5 | 0.00 | 0 |

p95: 46.6x better. Throughput: same.

### lock_contention
Change: no global synchronized block around the stock update
Response times: name:POST /api/orders

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 51.1 | 1628.9 | 2607.1 | 0.28 | 217 |
| after | 72.0 | 4.0 | 5.7 | 0.00 | 0 |

p95: 454.9x better. Throughput: 1.4x more.
Note: the before run could not deliver the planned rate, so its real response times were worse than shown.

### memory_leak
Change: the audit list is no longer kept for ever
Response times: name:GET /api/products

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 80.2 | 2.3 | 3.0 | 0.00 | 0 |
| after | 80.2 | 2.4 | 3.0 | 0.00 | 0 |

p95: same. Throughput: same.

### missing_index
Change: CREATE INDEX idx_orders_user_id ON orders (user_id)
Response times: name:GET /api/orders

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 198.9 | 32.0 | 37.2 | 0.00 | 0 |
| after | 199.7 | 1.2 | 1.9 | 0.00 | 0 |

p95: 19.2x better. Throughput: same.

### n_plus_one
Change: one JOIN instead of one reviews query per product row
Response times: size:100

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 300.0 | 8.3 | 13.6 | 0.00 | 0 |
| after | 300.0 | 3.9 | 5.2 | 0.00 | 0 |

p95: 2.6x better. Throughput: same.

### rate_limit
Change: limiter off for the test client (it was a rule, not a bug)
Response times: all requests

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 100.0 | 0.9 | 2.0 | 0.00 | 0 |
| after | 100.0 | 1.3 | 2.0 | 0.00 | 0 |

p95: same. Throughput: same.

### slow_supplier
Change: 800 ms client timeout with a local fallback
Response times: name:GET /api/products/:id/recommendations

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 19.1 | 1500.1 | 1500.8 | 100.00 | 0 |
| after | 20.0 | 13.8 | 19.0 | 0.00 | 0 |

p95: 78.8x better. Throughput: same.

### small_pool
Change: connection pool 3 -> 20
Response times: name:GET /api/products

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 66.1 | 1602.7 | 3001.9 | 22.50 | 91 |
| after | 74.3 | 2.6 | 6.1 | 0.00 | 0 |

p95: 491.0x better. Throughput: 1.1x more.
Note: the before run could not deliver the planned rate, so its real response times were worse than shown.

### thread_starve
Change: no blocking sleep on the 2-thread executor
Response times: name:GET /api/products/:id

| run | requests/s | median ms | p95 ms | errors % | dropped |
|---|---|---|---|---|---|
| before | 48.8 | 4999.8 | 5000.8 | 24.02 | 95 |
| after | 60.0 | 1.7 | 2.4 | 0.00 | 0 |

p95: 2090.9x better. Throughput: 1.2x more.
Note: the before run could not deliver the planned rate, so its real response times were worse than shown.
