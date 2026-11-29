# Section 20 assignment: a release check job

Time: about 40 minutes. Jenkins from this section on `http://localhost:8090`, QuickPizza on 3333.
(The outline lists a quiz for this section; this hands-on task is optional practice.)

## Task
Write a declarative Jenkinsfile for a job called `k6-release-check`:

1. Parameters: `ENVIRONMENT` (choice: `local`, `staging`) and `SIMULATE_SLOW_RELEASE` (boolean, default off).
2. Stage "Target": map the environment name to `LOCAL_BASE_URL` / `STAGING_BASE_URL`, fail on an unknown name,
   and check `/ready` before testing.
3. Stage "Login": run `ci/tests/login.js` with the credential `quickpizza-user`. The password must not appear in the log.
4. Stage "Smoke": run `ci/tests/smoke.js` in a `grafana/k6:2.4.0` Docker agent.
   When `SIMULATE_SLOW_RELEASE` is on, set `INJECT_DELAY=0.8`.
5. Always: publish the JUnit result and archive `results/`.
6. On failure: print one line that says whether it was a threshold (exit code 99) or something else.

## Check yourself
- A build with the defaults is green and shows 3 passed tests under "Test Result".
- A build with `SIMULATE_SLOW_RELEASE` ticked is red, "Test Result" shows 1 failed test
  (`http_req_duration p(95)<500`), and the console says it was a threshold.
- The console of the Login stage shows `****` where the password would be.

## Hints
- `sh(returnStatus: true, script: '...')` gives you the exit code without failing the step at once.
- `reuseNode true` in the Docker agent keeps the workspace of the outer agent, so `post` can see `results/`.
- The solution is registered in the course Jenkins as the job `k6-assignment-release-check`.
