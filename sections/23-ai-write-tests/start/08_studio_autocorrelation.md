# 23.8 k6 Studio autocorrelation with Grafana Assistant

**Class: demo, `needs-owner-account`.** This lesson cannot be run on the build box: autocorrelation calls
Grafana Assistant, which needs a signed-in Grafana Cloud account. Everything below the line "What to record"
must be recorded by the owner on a machine that is signed in. Nothing in this file was run by us; the product
facts come from Grafana's announcements listed at the end and must be checked on screen during recording.

## What the lesson shows
1. k6 Studio (desktop app) records a browser session through its proxy and produces a HAR.
2. A recording replayed as-is fails on the second run, for the reasons in lesson 23.6: recorded tokens and ids.
3. Studio fixes this with **rules**: a correlation rule extracts a value from a response and replaces it in
   later requests. Writing rules by hand is lesson 12.11.
4. **Autocorrelation** asks Grafana Assistant to find those values and propose the rules. You review each
   proposed rule and accept or reject it; the output is still a normal k6 script you can read.

## Why QuickPizza is a poor target for this demo
We tested it: QuickPizza accepts ANY 16-character token (`Authorization: Token 0000000000000000` returns 200),
and a token still works after logout. A recording replayed against QuickPizza does not fail, so autocorrelation
has nothing visible to fix. **Record this lesson against SlowShop** (`http://localhost:8081/`): it issues a JWT
per login, returns 401 for a bad one and 404 for another user's order, so the uncorrelated replay fails and the
corrected one passes. The flawed and fixed scripts for exactly this are
`10_mistakes/m5_no_correlation_flawed.js` and `m5_no_correlation_fixed.js`, both run on the box.

## What to record (owner, signed in)
| Step | Action | What the viewer sees |
|---|---|---|
| 1 | Open k6 Studio, sign in to Grafana Cloud (Settings) | Assistant features become available |
| 2 | New recording, start URL `http://localhost:8081/` | Studio opens a browser |
| 3 | Log in as `user7@example.test`, open a product, add to cart, check out, open the order | Requests appear, grouped |
| 4 | Stop. Create a test from the recording. Add `localhost:8081` to allowed hosts | Request list without noise |
| 5 | Validate the script with no rules | 401 or 404 on cart and order requests |
| 6 | Run autocorrelation | Proposed rules: the JWT from `POST /api/auth/login`, the order id from `POST /api/orders` |
| 7 | Open each proposed rule: extractor, the requests it replaces in. Accept | Rules appear in the rule list |
| 8 | Validate again | All requests 2xx |
| 9 | Export the script and open it | Plain k6: read `m5_no_correlation_fixed.js` next to it |

## Review points to say on camera
- Autocorrelation proposes; you approve. Check that each rule extracts from the right response and that no
  recorded value is left: search the exported script for the recorded token's first characters.
- It finds server-created values. It does not create test data: one recorded user is still one user
  (mistake 3 in lesson 23.10). Add a parameterization rule or a data file.
- The recording is sent to a cloud service for analysis. Record against test environments with test accounts.
- Grafana Assistant inside Grafana Cloud can also write a k6 script from a plain-language request. Same account
  requirement, same review checklist.

## VERIFY before recording
- VERIFY: exact menu names and the button label for autocorrelation in the installed Studio version.
- VERIFY: whether autocorrelation is included in the free Grafana Cloud tier and any usage limit.
- VERIFY: Studio records HTTPS and plain-HTTP localhost targets without extra proxy settings on the recording OS.

Sources named in the syllabus: Grafana "k6 Studio 2.0" what's-new page (2026-08-19) and the Grafana blog post
on k6 script authoring with Grafana Assistant.
