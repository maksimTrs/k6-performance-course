# Studio rules: correlation, parameters, think time

Class: demo (no typed code; the instructor works in Studio). Everything below was done on the build box with
k6 Studio 2.1.3 and the recording from the Studio recording lesson (10_k6_studio.install.md). Screens: `10_studio/screens/08` to `14`.

## What the viewer sees
1. **Create test > HTTP test.** Studio asks how to configure it: "Configure with Assistant" (needs a Grafana Cloud
   sign-in) or "Configure manually". We choose **Open generator** (manual). No account needed.
2. **Allowed hosts.** Tick only the app's host. Chrome's own traffic (google.com, gvt1.com) stays out of the test.
   Leave "Include static assets" off: a load test of the API does not need 51 images and scripts.
3. **Why rules are needed.** Without rules the script replays the recorded CSRF token in the login body.
   QuickPizza answers a stale token with **401** (checked with curl on the box: stale token 401, fresh token 200).
   The recorded pizza id is the opposite kind of bug: the rating still returns 201, but it rates somebody
   else's pizza. Correlation fixes both: a value the server gave us in one response goes back in a later request.
   (Not verified: the exact rows Studio's Validator shows for a rule-less generator. Validate was only run with
   the rules in place.)
4. **Rule 1, correlation (CSRF token).** Extractor: filter `/api/csrf-token`, target *Headers*, type *Begin-End*,
   begin `csrf_token=`, end `;`. Replacer: all requests. Studio now reads the token from the `Set-Cookie` header
   of every run and puts it into the cookie and the JSON body of the login request.
5. **Rule 2, correlation (pizza id).** Extractor: filter `/api/pizza`, target *Body*, type *JSON path*, path
   `pizza.id`. Replacer filter: `/api/ratings`. The rating now goes to the pizza this user really got.
6. **Rules 3 and 4, parameterization.** Filter `/api/users/token/login`, JSON path `username` (and `password`),
   replace with a **variable** from Test data. Variables can later be swapped for a CSV or JSON data file.
7. **Verification rule** (created by default): every response must have the recorded status code. It becomes a
   `check()` per request.
8. **Test options.** Load profile: ramping VUs, 5 users, 10 s up / 15 s hold / 5 s down. Think time: *between
   groups*, random 1 to 3 seconds. Thresholds can be added in the same dialog.
9. **Validate** runs one iteration and shows each request with its real status: all 200/201.
10. **Export script** and run it with plain k6.

## Files in `10_studio/`
| File | What it is |
|---|---|
| `quickpizza-login-order.k6g` | The generator: recording path, allowed hosts, the five rules, load profile, think time. Plain JSON. |
| `studio_http_generated.js` | The script Studio exported from that generator. |
| `quickpizza-browser.k6b` | The browser test definition (the Studio recording lesson). |
| `studio_browser_recorded.js` | The browser script Studio exported. |
| `screens/` | One screenshot per step. |

The HAR recording (3 MB) is not in the repo: record your own as in 10_k6_studio.install.md.

Two honest notes about how these files were made:
- The recording was done against `http://10.0.0.10:3333` (the box's private IP). In the two committed files
  the host was replaced with `quickpizza.test` using `sed`, so they run on any machine that has the hosts-file
  line from the Studio recording lesson (10_k6_studio.install.md). The edited script was run again after the replacement (54 iterations, 864 checks, 0 failed).
- The rules were written into the `.k6g` JSON file directly (the rule form has many fields and was not driven
  through the UI on the headless box). Studio loaded the file, showed the five rules in its rule list
  (`screens/13_generator_rules.png`), validated and exported from it. Filling the same values in the form is the
  on-camera path; the form itself is shown in `screens/12_correlation_rule_form.png`.

## Run it
```
k6 run 10_studio/studio_http_generated.js
```

## What to say about the generated code
- It is long and repetitive (one `params` block per request, recorded `traceparent` headers left in). That is fine
  for a generated file; do not edit it by hand. Change the rules and export again.
- Correlation shows up as `correlation_vars["correlation_0"]` (a regular expression on `Set-Cookie`) and
  `correlation_vars["correlation_1"] = resp.json().pizza.id`.
- Parameterization shows up as the `VARS` object at the top.
- Think time is the last line: `sleep(Math.random() * (3 - 1) + 1)`.
- What Studio did NOT do for us without the Assistant: it did not find the CSRF token or the pizza id. We had to
  know the application. Autocorrelation (Grafana Cloud sign-in, Grafana Assistant) proposes such rules itself.
