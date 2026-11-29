# Solution: review of `ai_generated_ratings_test.js`

| # | Mistake | Line(s) | Evidence |
|---|---|---|---|
| 1 | Wrong executor | options | "30 ratings per second" was written as `vus: 30`. With no sleep the rate is whatever the server allows (thousands per second on our box), not 30. |
| 2 | No think time | whole default function | Four requests back to back, no `sleep`. |
| 3 | Shared test data | `users[0]`, `JSON.parse(open())` | Every VU is the same user; the file is parsed once per VU. |
| 4 | Hard-coded secrets or URL | login body, 4 URLs | Password literal; host name repeated in every request. |
| 5 | No correlation | `Authorization`, `pizza_id: 1` | The login response is checked and thrown away; a literal token is used. The pizza response is ignored; pizza 1 is rated every time. (QuickPizza accepts any 16-character token, so this does not fail here. On a real API it is a 401.) |
| 6 | Cannot fail | options | Four checks, no thresholds: exit code 0 whatever happens. |
| 7 | Invented or outdated API | none | Not present. |
| 8 | URL used as metric name | `GET /api/ratings/${ratingId}` | No `name` tag: one metric series per rating id. |

Six present, one absent (7), and mistake 5 present but invisible on this target: that is the lesson of the
assignment. A run that passes does not prove a script is right.

## Improved prompt
See `ai/prompts/04_prompt_to_script.md` for the pattern. The version for this task:

```text
Goal: can QuickPizza take 30 ratings per second for 20 seconds?
Facts: target http://localhost:3333 (BASE_URL env, that default). Login POST /api/users/token/login
{"username","password"} -> {"token"}. POST /api/pizza with "Authorization: Token <token>" -> {"pizza":{"id"}}.
POST /api/ratings {"pizza_id","stars"} -> 201 {"id"}. GET /api/ratings/{id} -> 200.
Rules: arrival-rate executor at 30 iterations/s, say how many VUs and why; register one unique user per VU
and log in once per VU; password from k6/secrets; pizza id and rating id from responses; name tag = method +
route template; thresholds: checks > 99%, failed < 1%, p95 of the rating POST < 300 ms, no dropped iterations,
at least 500 requests.
Proof: validate_script with stderr; run_script; show the thresholds block.
```
