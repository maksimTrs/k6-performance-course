# Section 20: Jenkins

Jenkins LTS runs in Docker on `http://localhost:8090`, configured entirely from `ci/jenkins/`
(Dockerfile, `plugins.txt`, `casc/jenkins.yaml`, `casc/jobs.groovy`). No setup wizard. Every job below exists when
Jenkins starts. Start: `ci/jenkins/up.sh`. Run a job from the terminal: `ci/jenkins/run_job.sh <job> [NAME=value ...]`.
Jobs read their Jenkinsfile from the course repo ("Pipeline script from SCM", default `file:///course`).

All jobs were run on the build box against QuickPizza on 3333 (and the "staging" copy on 3340).
Console logs are in `RUNLOG.md`, screenshots in `screens/`.

| ref | title | class | file | Jenkins job / run command | what the viewer sees |
|---|---|---|---|---|---|
| 20.1 | Installing Jenkins in Docker (and Java, on camera) | install | `final/01_jenkins_in_docker.install.md` | `cd ci/jenkins && ./up.sh` | Image build with plugins, Jenkins ready on 8090 with jobs and credentials already there; `java -version` 21 and `k6 version` 2.4.0 inside the container. Screen: `screens/01_dashboard.png` |
| 20.2 | Freestyle job running k6 | code | `final/02_freestyle_build_step.sh` | job `k6-02-freestyle` ; `./run_job.sh k6-02-freestyle` | Git checkout, the shell step, k6 summary, "Archiving artifacts", `Finished: SUCCESS`. Screen: `02_freestyle_job.png` |
| 20.3 | Jenkinsfile: declarative pipeline | code | `final/03_jenkinsfile_declarative.groovy` | job `k6-03-declarative` | Stages Prepare and Smoke test, readiness check, k6 run, artifacts. Screen: `03_declarative_console.png` |
| 20.4 | k6 in a Docker agent | code | `final/04_docker_agent.groovy` | job `k6-04-docker-agent` | `docker run ... --entrypoint= ... grafana/k6:2.4.0`, `k6 version` from the container, test green, container stopped. Screen: `04_docker_agent_console.png` |
| 20.5 | Publishing HTML and JUnit reports, trend graphs | code | `final/05_reports.groovy` | job `k6-05-reports`, 4 builds, build 3 with `INJECT_DELAY=0.8` | Build 3 red with 1 failed test "http_req_duration p(95)<500"; Test Result Trend graph; "k6 report" page with the k6 dashboard; Plots page with p95/avg per build. Screens: `05_reports_*.png` |
| 20.6 | Parameters: pick the test type and environment | code | `final/06_parameters.groovy` | job `k6-06-parameters` ; `./run_job.sh k6-06-parameters TEST_TYPE=load ENVIRONMENT=staging TIME_SCALE=0.03` | First build without a form (defaults); then builds named "#2 load @ staging", target switched to port 3340. Screen: `06_parameters_job.png` |
| 20.7 | Credentials | code | `final/07_credentials.groovy` | job `k6-07-credentials` | `QP_PASSWORD=**** k6 run ...`, login checks green, the echo prints `the password is ****`. Screen: `07_credentials_console.png` |
| 20.8 | Jenkins plus Grafana Cloud k6 | code, needs-owner-account | `final/08_jenkins_cloud.groovy` | job `k6-08-cloud` | With no token: build stops in the first stage, result `NOT_BUILT` (proven). With a token: `k6 cloud run --local-execution` and a link to the cloud run (NOT proven, needs the owner's account). Screen: `08_cloud_not_built.png` |
| 20.9 | GitLab CI and others in ten minutes | code (lint only) | `final/09_gitlab-ci.yml` | `check-jsonschema --builtin-schema vendor.gitlab-ci 09_gitlab-ci.yml` | `ok -- validation done`. Not run on GitLab. |
| - | The complete pipeline | reference | `ci/jenkins/Jenkinsfile` | job `k6-pipeline` | Parameters + credentials + two Docker-agent stages + all three reports. Screens: `09_pipeline_job.png`, `09_pipeline_build.png` |

Assignment (optional, the outline has a quiz): `assignments/brief.md`, solution `assignments/solution/Jenkinsfile.groovy`,
job `k6-assignment-release-check`.

Lesson count: 1 install, 8 code (one of them needs-owner-account for its second half, one lint only).
