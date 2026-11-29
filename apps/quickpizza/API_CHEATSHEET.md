# QuickPizza API cheat sheet

Source: `quickpizza-openapi.yaml` in this folder (copied from the QuickPizza repository, 39 operations).
Every request below was sent with curl to `http://localhost:3333` on the build box on 2026-11-18 and the
replies are the real ones (long ones cut with `...`). Where the running app differs from the OpenAPI file,
the difference is marked **Observed**.

Base URL: `http://localhost:3333`. In scripts: `const BASE_URL = __ENV.BASE_URL || 'http://localhost:3333';`

## Authentication in one minute

- Protected endpoints want the header `Authorization: Token <16 characters>`.
- A demo user is built in: username `default`, password `12345678`, token `abcdef0123456789`.
  The token is public (it is printed in QuickPizza's own examples). You can skip login and use it directly.
- To act as your own user: register, log in, use the token you get back.

```
POST /api/users              {"username","password"}   -> 201 {"id":104,"username":"a2user22937"}
POST /api/users/token/login  {"username","password"}   -> 200 {"token":"wfnthww1XoSbrHZu"}
then send                    Authorization: Token wfnthww1XoSbrHZu
```

**Observed**
- `Authorization: Bearer <token>` is accepted too. The bare token with no prefix gets `401`.
- A wrong password for a registered user gives `401 {"error":"authentication failed"}`.
  The `default` user is special: login returns its token whatever password you send.
- `POST /api/users/token/logout` returns `200`, and the token still works afterwards. Do not write a
  check that expects a `401` after logout.
- Registering a name twice gives `400 {"error":"username already taken"}`. In a load test every virtual
  user needs its own username.
- `POST /api/users/token/login?set_cookie=true` also sets the cookie `qp_user_token` (the web page uses it).

## The endpoints the course uses

### Pizza (token needed)

| Method and path | What it does | Success |
|---|---|---|
| `POST /api/pizza` | Make a pizza recommendation that fits the restrictions in the body | `200` |
| `GET /api/pizza/{id}` | Read a pizza made earlier | `200`, unknown id `404` |
| `GET /api/doughs` | The three doughs | `200` |
| `GET /api/tools` | The three tools | `200` |
| `GET /api/ingredients/{type}` | `type` is `olive_oil`, `tomato`, `mozzarella` or `topping` | `200`, other type `400` |

Request body for `POST /api/pizza` (schema `Restrictions`; every field is optional, `{}` is valid):

```json
{
  "maxCaloriesPerSlice": 1000,
  "mustBeVegetarian": false,
  "excludedIngredients": [],
  "excludedTools": [],
  "maxNumberOfToppings": 5,
  "minNumberOfToppings": 2
}
```

```bash
curl -X POST http://localhost:3333/api/pizza \
  -H "Authorization: Token abcdef0123456789" -H "Content-Type: application/json" \
  -d '{"mustBeVegetarian":true,"maxNumberOfToppings":2,"minNumberOfToppings":2}'
```

```json
{"pizza":{"id":2644,"name":"The Busy Capricciosa",
          "dough":{"ID":2,"name":"Thick","caloriesPerSlice":200},
          "ingredients":[{"ID":2,"name":"Olive oil","caloriesPerSlice":100,"vegetarian":true}, ...],
          "tool":"Scissors"},
 "calories":450,"vegetarian":true}
```

**Observed**
- No token: `401 {"error":"authentication failed"}`.
- No body at all: `400 {"error":"EOF"}`. Send at least `{}`.
- Dough and ingredient ids come back as `ID` (capitals); the pizza id is `id`. The OpenAPI examples show
  `id` everywhere. Read `pizza.id`, `pizza.dough.ID`.
- Every call saves a new pizza, so `pizza.id` goes up by one or more each time.
- Under overload the reply is `500` with an empty body.

```bash
curl -H "Authorization: Token abcdef0123456789" http://localhost:3333/api/doughs
# {"doughs":[{"ID":1,"name":"Thin","caloriesPerSlice":100},{"ID":2,"name":"Thick","caloriesPerSlice":200},{"ID":3,"name":"Stuffed","caloriesPerSlice":300}]}

curl -H "Authorization: Token abcdef0123456789" http://localhost:3333/api/tools
# {"tools":["Knife","Pizza cutter","Scissors"]}

curl -H "Authorization: Token abcdef0123456789" http://localhost:3333/api/ingredients/olive_oil
# {"ingredients":[{"ID":1,"name":"Extra virgin olive oil","caloriesPerSlice":50,"vegetarian":true},{"ID":2,"name":"Olive oil","caloriesPerSlice":100,"vegetarian":true}]}

curl -H "Authorization: Token abcdef0123456789" http://localhost:3333/api/pizza/1
# {"id":1,"name":"A Funny Capricciosa","dough":{"ID":1,"name":"Thin","caloriesPerSlice":100},"ingredients":[...],"tool":"..."}
```

### Ratings (token needed; each user sees only their own)

| Method and path | Body | Success |
|---|---|---|
| `POST /api/ratings` | `{"pizza_id":1,"stars":5}` (stars 1 to 5) | `201 {"id":16,"stars":4,"pizza_id":1}` |
| `GET /api/ratings` | | `200 {"ratings":[{"id":1,"stars":5,"pizza_id":1}, ...]}` |
| `GET /api/ratings/{id}` | | `200`, `404` |
| `PUT /api/ratings/{id}` | `{"pizza_id":1,"stars":2}` | `200` |
| `PATCH /api/ratings/{id}` | `{"stars":3}` | `200` |
| `DELETE /api/ratings/{id}` | | `204` |
| `DELETE /api/ratings` | deletes all of this user's ratings | `204` |

`stars` outside 1 to 5: `400 {"error":"number of stars must be between 1 and 5 (inclusive)"}`.

### Public text endpoints (no token; good for a first GET)

| Path | Reply |
|---|---|
| `GET /api/quotes` | `{"quotes":["\"Pizza makes anything possible...\" - Ernest Hemingway", ...]}` (6 quotes) |
| `GET /api/names` | `{"names":["Americana","Bolognese", ...]}` |
| `GET /api/adjectives` | `{"adjectives":["Able","Bad", ...]}` |
| `GET /api/config` | `{}` |

### Admin and CSRF (used by the web page; the browser section needs them)

```
POST /api/admin/login?user=admin&password=admin  -> 200 {"token":"dbuv6c62e7es73fkss20"} + cookie admin_token
POST /api/csrf-token                             -> 200, empty body, cookie csrf_token=<32 characters>
```

Note that the admin login takes its credentials in the **query string**, not in a JSON body.

### System

| Path | Use |
|---|---|
| `GET /ready` | readiness probe, `200` with an empty body. Use it in `setup()` to fail fast. |
| `GET /healthz` | liveness probe, `200` |
| `GET /metrics` | the app's own Prometheus metrics (Go runtime and request metrics) |

### HTTP testing helpers (no token; an httpbin inside QuickPizza)

Handy when a lesson needs a slow reply or an error on demand.

| Path | Reply |
|---|---|
| `GET /api/status/{code}` | answers with that status: `/api/status/503` gives `503` |
| `GET /api/delay/{d}` | waits, then `200`. `/api/delay/0.5` and `/api/delay/500ms` both took 0.50 s |
| `GET /api/bytes/{n}` | `n` random bytes |
| `GET /api/headers` | `{"headers":{"Accept":"*/*","Host":"localhost:3333","User-Agent":"curl/8.5.0"}}` |
| `GET /api/cookies`, `POST /api/cookies` | read cookies `{"cookies":{"x":"1"}}`, set cookies |
| `GET /api/json?a=1` | `{"a":"1"}` (query string as JSON); `/api/xml` the same as XML |
| `GET /api/get`, `POST /api/post`, `PUT /api/put`, `PATCH /api/patch`, `DELETE /api/delete` | echo; `POST /api/post` returns the body you sent |
| `GET /api/basic-auth/{user}/{password}` | `curl -u joe:pw .../api/basic-auth/joe/pw` gives `{"authenticated":true,"password":"pw","user":"joe"}` |

## Fault injection

Environment variables at start (see `README.md`) are the reliable way:
`QUICKPIZZA_DELAY_RECOMMENDATIONS_API_PIZZA_POST=1s`, `QUICKPIZZA_FAIL_RATE_RECOMMENDATIONS_API_PIZZA_POST=10`.

**Observed:** QuickPizza's `docs/inject-errors.md` also describes request headers
(`x-error-record-recommendation`, `x-delay-record-recommendation`). Against the `quickpizza-local` image used
here they had no effect: the request with `x-delay-record-recommendation: 1s` came back `200` in 0.1 s.
The course does not rely on them.

## Not in the OpenAPI file

- WebSocket endpoint `ws://localhost:3333/ws` and the gRPC service on port 3334 (`proto/quickpizza.proto` in
  the QuickPizza repository). They belong to the protocol sections.
- `GET /api/internal/recommendations` and other `/api/internal/*` paths are the app calling itself. You will
  see them in its log; do not test them directly.
