# Section 8: HTTP and APIs in depth

Target: the shared **QuickPizza** on `http://localhost:3333` (real API read from `quickpizza-openapi.yaml`).
All commands run from `sections/08-http-apis/final/`. Verified on k6 **v2.4.0**; real output is in `RUNLOG.md`.

Before the redirects, http.query, upload, tuning and TLS lessons start the helper server (Node 20, no dependencies):
`./helpers/start.sh` (http `18100`, https `18101` with a self-signed certificate; stop with `./helpers/stop.sh`).
It exists only for what QuickPizza does not have: redirects with a `Location` header, a multipart receiver that
verifies the upload, the HTTP `QUERY` method, a "which TCP connection am I on" endpoint, and TLS.
PUT/PATCH/DELETE, cookies, CSRF, status codes, delays and byte payloads all use QuickPizza itself.

| Ref | Title | Class | File | Run command | What the viewer sees |
|---|---|---|---|---|---|
| 8.1 | HTTP and JSON refresher for testers | code | `01_http_json_refresher.js` | `k6 run 01_http_json_refresher.js` | Status + status text, a 401 and a 503 side by side, the Content-Type header, the body as a string then parsed, query parameters and request headers echoed by the server, timings, 3 green checks |
| 8.2 | POST: register a user | code | `02_post_register_user.js` | `k6 run 02_post_register_user.js` | `201 {"id":..,"username":..}`; then the two classic mistakes: an object body sent as a form (400, JSON parser error) and the same user twice (400 `username already taken`) |
| 8.3 | Parsing JSON and correlation: carry the id forward | code | `03_json_parsing_correlation.js` | `k6 run 03_json_parsing_correlation.js` | A pizza id invented by the server, read with `res.json('pizza.id')`, path syntax into arrays, business checks on the data, then `GET /api/pizza/{id}` proving the same pizza came back |
| 8.4 | Token login and authenticated requests | code | `04_token_login_auth.js` | `k6 run 04_token_login_auth.js` | 401 without a token; login once per VU (iteration 0 logs in, iteration 1 prints "reusing the token"); `Authorization: Token ...`; wrong password gives 401; `http_req_failed` 50% from the intended 401s (teaser for 8.12) |
| 8.5 | The full flow: register, log in, order pizza, rate it | code | `05_full_flow.js` | `k6 run 05_full_flow.js` | 5 VUs for 20 s, 3 groups, 9 checks all green, 3 thresholds passing, 25 iterations |
| 9.7 (was 8.6) | PUT, PATCH and DELETE | code | `06_put_patch_delete.js` | `k6 run 06_put_patch_delete.js` | PUT replaces, the same PUT again leaves the same state, PATCH keeps `pizza_id`, DELETE answers 204 with a `null` body, GET after delete is 404 marked expected (`http_req_failed` 0%) |
| 9.8 (new) | Redirects and response headers | code | `06c_redirects_headers.js` | `k6 run 06c_redirects_headers.js` | The header names QuickPizza sends; `Content-Type` read by its canonical name, lower case gives `undefined`; a followed redirect (final URL) vs `redirects: 0` (301 + `Location`); a 3-hop chain = 4 requests |
| 8.6 extra | `http.query` (new in v2.4) | demo | `06b_http_query.js` | `k6 run 06b_http_query.js` | `method sent: QUERY, status: 200`, a filtered pizza list from a JSON body; QuickPizza answering 405 to QUERY |
| 8.7 | Cookies and sessions | code | `07_cookies_sessions.js` | `k6 run 07_cookies_sessions.js` | The jar is empty at the start of BOTH iterations; Set-Cookie stored and sent back; login refused without the CSRF value (`invalid csrf token`) and accepted with it; cookie-only auth (200); `jar.set` and per-request cookies; 401 after logout |
| 8.8 | Batch and parallel requests | code | `08_batch_parallel.js` | `k6 run 08_batch_parallel.js` | `4 requests one after another: ~2000 ms`, `in one batch: ~500 ms`, `10 requests in one batch, 6 per host: ~1000 ms`; named responses from an object batch; mixed GET + POST |
| 8.9 | File upload | code | `09_file_upload.js` | `k6 run 09_file_upload.js` | The helper's answer with file name, size and SHA-256; checks that size and hash equal the local bytes; two files in one request; the raw multipart body echoed by QuickPizza `/api/post` |
| 8.10 | Tuning: timeouts, connection reuse, discardResponseBodies | code | `10_tuning_timeouts_reuse_discard.js` | `k6 run 10_tuning_timeouts_reuse_discard.js` then `-e REUSE=off` then `-e DISCARD=on` | `status=0 error="request timeout" error_code=1050`; `5 requests used 1 connection(s)` vs `5 connection(s)` with reuse off; `body kept=true` vs `false`, and one body kept with `responseType: 'text'` |
| 8.11 | TLS, self-signed certificates, `insecureSkipTLSVerify` | code | `11_tls_self_signed.js` | `k6 run 11_tls_self_signed.js` (fails), `k6 run -e INSECURE=true 11_tls_self_signed.js`, `SSL_CERT_FILE=../helpers/certs/server.crt k6 run 11_tls_self_signed.js` | Run 1: `x509: certificate signed by unknown authority`, status 0, error_code 1310. Run 2 and 3: 200, `tls1.3`, cipher name, handshake time on the first request and 0 on the second |
| 8.12 | Expected statuses and responseCallback | code | `12_expected_statuses_response_callback.js` | `k6 run 12_expected_statuses_response_callback.js` | `http_reqs 6`, `http_req_failed 40.00% 2 out of 5`: 404 and the intended 401 are not failures, the 503 and a 200-that-should-be-401 are, one request is left out with `null`. The threshold fails on purpose (exit 99) |
| 8.13 | The new `expect` assertions library | code | `13_expect_assertions.js` | `k6 run 13_expect_assertions.js`, `-e BREAK=soft` (exit 110), `-e BREAK=hard` (exit 108) | All pass silently; a soft failure prints Expected/Received with file and line, every iteration still finishes, exit 110; a hard failure aborts the whole test after 1 of 6 iterations, exit 108 |
| 8.14 | Refactoring: a request helper and an API client | code | `14_api_client_refactor.js` + `lib/http-helper.js` + `lib/quickpizza-client.js` | `k6 run 14_api_client_refactor.js` | The 8.5 flow in a dozen readable lines; the summary lists one check per endpoint (`POST /api/users -> 201` ... `DELETE /api/ratings/{id} -> 204`), `http_req_failed 0.00%` |

## Assignments (`assignments/`)

| Ref | After lesson | Folder | Run | Result |
|---|---|---|---|---|
| A8.1 Make a POST | 8.2 | `01-make-a-post/` (`brief.md`, `solution.js`) | `k6 run solution.js` | 6 registrations, 5 checks green |
| A8.2 Create a resource | 8.5 | `02-create-a-resource/` | `k6 run solution.js` | login in `setup()`, order + rating, thresholds pass |
| A8.3 Retrieve after creation | 8.12 | `03-retrieve-after-creation/` | `k6 run solution.js` | create, GET, PATCH, GET, DELETE, GET 404 marked expected; `checks rate==1`, `http_req_failed rate==0` |

## Facts confirmed by running (k6 v2.4.0)

- QuickPizza auth header is `Authorization: Token <token>`; the fixed token `abcdef0123456789` works for anonymous use.
- `POST /api/users` accepts JSON without a Content-Type header, but rejects a form body with 400.
- Once a `csrf_token` cookie exists, login requires the same value in the body field `csrf`.
- `/api/pizza` restrictions `maxNumberOfToppings` did not limit the ingredient count in our runs (7 came back with max 4), so no lesson asserts on it.
- `res.body` is `null` (not `''`) for a 204.
- k6 clears the VU cookie jar at the start of every iteration.
- `expect` import that works: `https://jslib.k6.io/k6-testing/0.6.1/index.js`. `toMatch` does not exist in 0.6.1.
- `http.query` sends the method `QUERY`; QuickPizza local answers 405.
- Trusting a self-signed certificate with `SSL_CERT_FILE` works on Linux; no script option exists for a custom CA.


## Course order (outline_v2, section 9)
9.1=01, 9.2=02, 9.3=03, 9.4=04, 9.5=12, 9.6=05, 9.7=06_put_patch_delete, 9.8=06c_redirects_headers, 9.9=06b, 9.10=07, 9.11=08, 9.12=09, 9.13=10, 9.14=11, 9.15=13, 9.16=14. File headers carry no lesson numbers (lane 6, 2026-11-18).
