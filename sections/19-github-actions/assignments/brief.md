# Section 19 assignment: a performance gate for SlowShop

Time: about 45 minutes. Target: SlowShop on `http://localhost:8081` (start it with
`docker compose up -d` in `apps/slowshop`).

## Task
SlowShop has no pipeline yet. Give it one.

### Part 1: the test (`slowshop_gate.js`)
One iteration is one shopper:
1. `GET /api/products?page=1&size=20` (name `product_list`)
2. `GET /api/products/{id}` for a random product from that list (name `product_detail`)
3. `POST /api/auth/login` once per VU with `user{n}@example.test` / the password from `SHOP_PASSWORD`
4. `POST /api/cart/items` with that product (name `cart_add`), then `GET /api/cart`

Thresholds: errors under 1 percent, overall p95 under 500 ms, `product_list` p95 under 300 ms,
checks above 99 percent. Use `ci/tests/lib/report.js` for the summary files.
The password must come from the environment. The script must fail fast when it is missing.

### Part 2: the workflow (`k6-slowshop-gate.yml`)
- Runs on pull requests that touch `apps/slowshop/**` and by hand.
- Starts SlowShop with its compose file, waits for `/health`, always tears it down.
- Runs the test with `grafana/setup-k6-action` and `grafana/run-k6-action`, k6 pinned to 2.4.0.
- Password from the secret `SHOP_PASSWORD`.
- Uploads `results/` as an artifact and writes `summary.md` to the run page, also on failure.
- Cancels an older run of the same pull request.

## Check yourself
- `SHOP_PASSWORD='Passw0rd!' k6 run slowshop_gate.js` exits with 0.
- Turn on a fault and run again: `curl -X PUT localhost:8081/admin/faults/n_plus_one -H 'Content-Type: application/json' -d '{"enabled":true}'`.
  The `product_list` threshold should cross and k6 should exit with 99. Turn the fault off again.
- `actionlint k6-slowshop-gate.yml` prints nothing.
- Without `SHOP_PASSWORD` the script stops with exit code 107 before sending load.

## Hints
- Log in inside the default function only when the VU has no token yet; keep the token in a module-level variable.
- A product id in the URL needs a `name` tag, or every product becomes its own row.
