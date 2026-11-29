# ci/ - k6 in pipelines (Sections 18 to 21)

Everything here was run on the build box with k6 v2.4.0. What was proven and what was not is listed per
lesson in `sections/19-github-actions/LESSONS.md`, `sections/20-jenkins/LESSONS.md` and the `RUNLOG.md` files.

```
ci/tests/            the test scripts every pipeline runs (target: QuickPizza, local)
  smoke.js           2 VUs, 15 s, three thresholds. INJECT_DELAY=0.8 makes it fail on purpose (exit code 99)
  shop.js            one script, TEST_TYPE=smoke|load|stress|soak, TIME_SCALE shrinks the durations
  login.js           reads QP_USER / QP_PASSWORD from the environment (secrets lessons)
  browser.js         one Chrome, Web Vitals thresholds, screenshot on failure
  lib/report.js      one handleSummary(): stdout + summary.json + summary.md + junit.xml + plot.csv
ci/scripts/
  wait_for.sh        poll a URL until it answers (the QuickPizza image has no shell for a healthcheck)
  compare_baseline.py  summary.json vs baseline, exit 1 on a regression
ci/baselines/smoke.json   committed fallback baseline for the baseline workflow
ci/github/
  compose.ci.yaml    the app for the workflows (QP_PORT lets two runs share a machine)
  install_workflows.sh   copies the lesson workflows to .github/workflows/ (or checks the copies here)
  workflows/         checked-in copies of sections/19-github-actions/final/*.yml
ci/jenkins/
  Dockerfile, plugins.txt, plugins.lock.txt, compose.yaml, .env.example
  casc/jenkins.yaml  users, credentials, global variables (Configuration as Code)
  casc/jobs.groovy   every job of Section 20 (Job DSL)
  init.groovy.d/relax-csp.groovy   lets the k6 HTML report render inside Jenkins
  Jenkinsfile        the complete pipeline (job k6-pipeline)
  up.sh, reload.sh, run_job.sh
```

## Quick start

```bash
# the tests, straight from a terminal
mkdir -p results && k6 run ci/tests/smoke.js

# GitHub Actions: install the workflows into a repo you can push
ci/github/install_workflows.sh .github/workflows

# the same workflows on your machine, no push needed (https://github.com/nektos/act)
act workflow_dispatch -W .github/workflows/k6-02-smoke.yml

# Jenkins on http://localhost:8090 (needs QuickPizza on 3333)
cd ci/jenkins && ./up.sh && ./run_job.sh k6-pipeline
```

## Things that bite

- k6 does not create folders. `mkdir -p results` before a run, or `handleSummary()` loses its files.
- `--summary-mode disabled` also switches `handleSummary()` off.
- A pipe (`k6 run ... | tee log`) hides k6's exit code unless the shell has `set -o pipefail`.
- The Jenkins jobs clone the repo from the folder mounted at `/course`, so that folder must be a git
  repository with at least one commit on `main`. Commit before you build, or point `COURSE_REPO_URL`
  in `ci/jenkins/.env` at your GitHub repo.
- After editing `casc/*.yaml|groovy` run `ci/jenkins/reload.sh`. A container restart alone did not
  bring a newly added job into Jenkins on the build box.
- Jenkins targets `host.docker.internal`, not `localhost`: inside the Jenkins container, localhost is Jenkins.
