# Prompt: Postman collection to k6

Input: `ai/samples/quickpizza.postman_collection.json` (v2.1, 2 folders, 4 requests, a pre-request script and
test scripts that set collection variables). It runs with `npx newman run` as is.

```text
Convert ai/samples/quickpizza.postman_collection.json into a k6 script. Translate, do not embed: no Postman
runtime, no pm.* shim, plain k6 code.

Mapping I expect:
- collection variables with a value -> read from __ENV with that value as the default
- variables set by scripts (pm.collectionVariables.set) -> local JavaScript variables
- pre-request script -> code before the request; make the generated username unique for many parallel users
- each pm.test -> a k6 check with the same words
- a pm.test on responseTime -> a threshold on a percentile of that request, not a check
- folders -> groups; request names -> the name tag

Add what Postman does not have: a load shape (3 VUs, 15 s), thresholds (checks, failed requests), think time
between requests, and stop the iteration early when login fails.

Proof: validate_script with stderr, then run_script, then a table of every pm.test and the check or threshold
it became.
```
