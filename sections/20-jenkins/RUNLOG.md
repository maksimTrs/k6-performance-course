# Section 20 run log

Build box: Ubuntu 24.04, k6 v2.4.0 (commit dd9395906d), Docker 29.10.0, Compose v5.7.2. Date: 2026-11-18.
Output is real, cut to the lines that matter and to 190 columns.

Jenkins 2.580.2 LTS (image `jenkins/jenkins:lts-jdk21`, Java 21.0.13), 81 plugins, started with `ci/jenkins/up.sh` under the compose project name `a8-jenkins` on port 8090. Jobs target the shared QuickPizza on 3333 through `host.docker.internal`; "staging" is a second QuickPizza on 3340 from the same compose file.

## 20.1 Install

```
$ cd ci/jenkins && cp .env.example .env && ./up.sh     (tail)
 Container a8-jenkins-jenkins-1 Starting 
 Container a8-jenkins-staging-app-1 Started 
 Container a8-jenkins-jenkins-1 Started 
waiting for Jenkins ........ ready: http://localhost:8090
```

```
$ docker compose exec jenkins sh -c 'java -version; k6 version; docker version --format {{.Server.Version}}; id'
openjdk version "21.0.13" 2026-10-20 LTS
k6 v2.4.0 (commit/dd9395906d, go1.27.3, linux/amd64)
29.10.0
uid=1000(jenkins) gid=1000(jenkins) groups=1000(jenkins),988
```

All eight lesson jobs existed after the first start, no wizard, no manual step. Plugin versions: `ci/jenkins/plugins.lock.txt`.

## 20.2 Freestyle job

```
$ ./run_job.sh k6-02-freestyle
Started by user admin
Checking out Revision 6b832cff0b1a17bf0c2a4026f918d6887056801a (refs/remotes/origin/main)
+ bash sections/20-jenkins/final/02_freestyle_build_step.sh
k6 k6 v2.4.0 (commit/dd9395906d, go1.27.3, linux/amd64)
target: http://host.docker.internal:3333
   ✓ checks.........................: 100.00% ✓ 216       ✗ 0  
   ✓ http_req_duration..............: avg=22.96ms min=190.74µs med=520.13µs max=122.3ms  p(90)=86.79ms  p(95)=99.37ms 
   ✓ http_req_failed................: 0.00%   ✓ 0         ✗ 162
     vus_max........................: 2       min=2       max=2Archiving artifacts
Finished: SUCCESS
== k6-02-freestyle #2 finished: SUCCESS
```

## 20.3 Declarative pipeline

```
$ ./run_job.sh k6-03-declarative
19:13:30 Started by user admin
19:13:30 Checking out Revision 424476640d98bfaebf930b82df66384e7c5ab7dd (refs/remotes/origin/main)
19:13:33 [Pipeline] stage
19:13:33 [Pipeline] { (Declarative: Checkout SCM)
19:13:33 Checking out Revision 424476640d98bfaebf930b82df66384e7c5ab7dd (refs/remotes/origin/main)
19:13:34 [Pipeline] stage
19:13:34 [Pipeline] { (Prepare)
19:13:34 + k6 version
19:13:34 k6 v2.4.0 (commit/dd9395906d, go1.27.3, linux/amd64)
19:13:34 + curl --silent --fail --max-time 5 --output /dev/null http://host.docker.internal:3333/ready
19:13:35 + rm -rf results
19:13:35 + mkdir -p results
19:13:35 [Pipeline] stage
19:13:35 [Pipeline] { (Smoke test)
19:13:35 + k6 run --quiet ci/tests/smoke.js
19:13:53      ✓ home is 200
19:13:53      ✓ quotes is 200
19:13:53      ✓ pizza is 200
19:13:53      ✓ pizza has a name
19:13:53    ✓ checks.........................: 100.00% ✓ 212       ✗ 0  
19:13:53    ✓ http_req_duration..............: avg=25.69ms  min=302.7µs  med=741.53µs max=124.14ms p(90)=96.71ms  p(95)=112.95ms
19:13:53    ✓ http_req_failed................: 0.00%   ✓ 0         ✗ 159
19:13:53 [Pipeline] stage
19:13:53 [Pipeline] { (Declarative: Post Actions)
19:13:53 Archiving artifacts
19:13:54 Finished: SUCCESS
== k6-03-declarative #1 finished: SUCCESS
```

## 20.4 Docker agent

```
$ ./run_job.sh k6-04-docker-agent
19:14:05 Started by user admin
19:14:05 Checking out Revision 424476640d98bfaebf930b82df66384e7c5ab7dd (refs/remotes/origin/main)
19:14:06 [Pipeline] stage
19:14:06 [Pipeline] { (Smoke test in a k6 container)
19:14:06 Checking out Revision 424476640d98bfaebf930b82df66384e7c5ab7dd (refs/remotes/origin/main)
19:14:07 + docker inspect -f . grafana/k6:2.4.0
19:14:07 $ docker run -t -d -u 1000:1000 --entrypoint= --add-host=host.docker.internal:host-gateway -w /var/jenkins_home/workspace/k6-04-docker-agent --volumes-from 548a591d778ddff9864a471952257ff8718
19:14:08 + k6 version
19:14:08 k6 v2.4.0 (commit/dd9395906d, go1.27.3, linux/amd64)
19:14:08 + rm -rf results
19:14:08 + mkdir -p results
19:14:08 + k6 run --quiet ci/tests/smoke.js
19:14:26      ✓ home is 200
19:14:26      ✓ quotes is 200
19:14:26      ✓ pizza is 200
19:14:26      ✓ pizza has a name
19:14:26    ✓ checks.........................: 100.00% ✓ 212       ✗ 0  
19:14:26    ✓ http_req_duration..............: avg=25.56ms  min=355.95µs med=1.33ms   max=125ms    p(90)=95.93ms  p(95)=109.46ms
19:14:26    ✓ http_req_failed................: 0.00%   ✓ 0         ✗ 159
19:14:26 Archiving artifacts
19:14:26 $ docker stop --time=1 48cd074a219233a634632431320a79b4c30ea7a7981ce3bb2998f2f3261c8095
== k6-04-docker-agent #1 finished: SUCCESS
```

## 20.5 Reports and trends (4 builds, build 3 slow)

```
$ ./run_job.sh k6-05-reports ; ... INJECT_DELAY= ; ... INJECT_DELAY=0.8 ; ... INJECT_DELAY=
== k6-05-reports #1 finished: SUCCESS
== k6-05-reports #2 finished: SUCCESS
== k6-05-reports #3 finished: FAILURE
== k6-05-reports #4 finished: SUCCESS
```

```
$ console of build 3
19:15:40 Started by user admin
19:15:40 Checking out Revision 424476640d98bfaebf930b82df66384e7c5ab7dd (refs/remotes/origin/main)
19:15:40 [Pipeline] stage
19:15:40 [Pipeline] { (Declarative: Checkout SCM)
19:15:40 Checking out Revision 424476640d98bfaebf930b82df66384e7c5ab7dd (refs/remotes/origin/main)
19:15:40 [Pipeline] stage
19:15:40 [Pipeline] { (Smoke test)
19:15:41 + rm -rf results
19:15:41 + mkdir -p results
19:15:41 + k6 run --quiet ci/tests/smoke.js
19:15:59      ✓ home is 200
19:15:59      ✓ quotes is 200
19:15:59      ✓ pizza is 200
19:15:59      ✓ pizza has a name
19:15:59    ✓ checks.........................: 100.00% ✓ 88       ✗ 0  
19:15:59    ✗ http_req_duration..............: avg=218.99ms min=285.93µs med=17.53ms max=803.2ms  p(90)=801.41ms p(95)=801.72ms
19:15:59    ✓ http_req_failed................: 0.00%   ✓ 0        ✗ 88 
19:15:59      vus_max........................: 2       min=2      max=2time="2026-11-18T19:15:56Z" level=error msg="thresholds on metrics 'http_req_duration' have been crossed"
19:15:59 [Pipeline] stage
19:15:59 [Pipeline] { (Declarative: Post Actions)
19:15:59 [Pipeline] junit
19:15:59 Recording test results
19:15:59 [Pipeline] publishHTML
19:15:59 [htmlpublisher] Archiving HTML reports...
19:15:59 [htmlpublisher] Archiving at BUILD level /var/jenkins_home/workspace/k6-05-reports/results to k6_20report
19:15:59 [htmlpublisher] Copying recursive using current thread
19:15:59 [Pipeline] plot
19:15:59 Archiving artifacts
19:16:00 ERROR: script returned exit code 99
19:16:00 Finished: FAILURE
== k6-05-reports #3 finished: FAILURE
```

## 20.6 Parameters

```
$ ./run_job.sh k6-06-parameters ; ... TEST_TYPE=load ENVIRONMENT=staging TIME_SCALE=0.03 ; ... TEST_TYPE=smoke ENVIRONMENT=local TIME_SCALE=1
== k6-06-parameters #1 finished: SUCCESS
== k6-06-parameters #2 finished: SUCCESS
== k6-06-parameters #3 finished: SUCCESS
```

```
$ console of build 2 (load @ staging)
19:17:30 Started by user admin
19:17:30 Checking out Revision 424476640d98bfaebf930b82df66384e7c5ab7dd (refs/remotes/origin/main)
19:17:30 [Pipeline] stage
19:17:30 [Pipeline] { (Declarative: Checkout SCM)
19:17:30 Checking out Revision 424476640d98bfaebf930b82df66384e7c5ab7dd (refs/remotes/origin/main)
19:17:30 [Pipeline] stage
19:17:30 [Pipeline] { (Pick the target)
19:17:31 + curl --silent --fail --max-time 5 --output /dev/null http://host.docker.internal:3340/ready
19:17:31 [Pipeline] stage
19:17:31 [Pipeline] { (Run k6)
19:17:31 + rm -rf results
19:17:31 + mkdir -p results
19:17:31 + k6 run --quiet ci/tests/shop.js
19:17:58      ✓ quotes is 200
19:17:58      ✓ pizza is 200
19:17:58      checks.........................: 100.00% ✓ 814       ✗ 0   
19:17:58    ✓ http_req_duration..............: avg=28.26ms min=348.02µs med=4.27ms  max=108.32ms p(90)=84.95ms p(95)=94.98ms 
19:17:58    ✓ http_req_failed................: 0.00%   ✓ 0         ✗ 814 
19:17:58 [Pipeline] stage
19:17:58 [Pipeline] { (Declarative: Post Actions)
19:17:58 [Pipeline] junit
19:17:58 Recording test results
19:17:58 Archiving artifacts
19:17:58 Finished: SUCCESS
== k6-06-parameters #2 finished: SUCCESS
```

## 20.7 Credentials

```
$ ./run_job.sh k6-07-credentials
19:16:40 Started by user admin
19:16:40 Checking out Revision 424476640d98bfaebf930b82df66384e7c5ab7dd (refs/remotes/origin/main)
19:16:40 [Pipeline] stage
19:16:40 [Pipeline] { (Declarative: Checkout SCM)
19:16:40 Checking out Revision 424476640d98bfaebf930b82df66384e7c5ab7dd (refs/remotes/origin/main)
19:16:40 [Pipeline] stage
19:16:40 [Pipeline] { (Login test)
19:16:41 + rm -rf results
19:16:41 + mkdir -p results
19:16:41 + QP_USER=default QP_PASSWORD=**** k6 run --quiet ci/tests/login.js
19:16:41      ✓ login is 200
19:16:41      ✓ login returns a token
19:16:41      ✓ ratings is 200 with the token
19:16:41    ✓ checks.........................: 100.00% ✓ 15         ✗ 0 
19:16:41    ✓ http_req_failed................: 0.00%   ✓ 0          ✗ 10
19:16:41 + echo the user is default and the password is ****
19:16:41 the user is default and the password is ****
19:16:42 [Pipeline] stage
19:16:42 [Pipeline] { (Declarative: Post Actions)
19:16:42 [Pipeline] junit
19:16:42 Recording test results
19:16:42 Finished: SUCCESS
== k6-07-credentials #1 finished: SUCCESS
```

The password is masked (`****`). The user name of a username/password credential is NOT masked by default; the console prints `default`.

## 20.8 Jenkins plus Grafana Cloud (guard path only)

```
$ ./run_job.sh k6-08-cloud     (no token configured)
19:16:50 Started by user admin
19:16:50 Checking out Revision 424476640d98bfaebf930b82df66384e7c5ab7dd (refs/remotes/origin/main)
19:16:50 [Pipeline] stage
19:16:50 [Pipeline] { (Declarative: Checkout SCM)
19:16:50 Checking out Revision 424476640d98bfaebf930b82df66384e7c5ab7dd (refs/remotes/origin/main)
19:16:50 [Pipeline] stage
19:16:50 [Pipeline] { (Check the cloud settings)
19:16:51 + [ **** != **** ]
19:16:51 [Pipeline] stage
19:16:51 [Pipeline] { (Run k6, stream to Grafana Cloud)
19:16:51 [Pipeline] stage
19:16:51 [Pipeline] { (Declarative: Post Actions)
```

The cloud stage itself was not run: it needs the owner's Grafana Cloud token and stack id.

## 20.9 GitLab CI (lint only)

```
$ check-jsonschema --builtin-schema vendor.gitlab-ci sections/20-jenkins/final/09_gitlab-ci.yml
ok -- validation done
```

## The complete pipeline (`ci/jenkins/Jenkinsfile`)

```
$ ./run_job.sh k6-pipeline ; ... TEST_TYPE=load ENVIRONMENT=staging TIME_SCALE=0.03 ; ... TEST_TYPE=smoke ENVIRONMENT=local TIME_SCALE=1
== k6-pipeline #1 finished: SUCCESS
== k6-pipeline #2 finished: SUCCESS
== k6-pipeline #3 finished: SUCCESS
```

```
$ console of build 2
19:18:55 Started by user admin
19:18:55 Checking out Revision 424476640d98bfaebf930b82df66384e7c5ab7dd (refs/remotes/origin/main)
19:18:55 [Pipeline] stage
19:18:55 [Pipeline] { (Declarative: Checkout SCM)
19:18:55 Checking out Revision 424476640d98bfaebf930b82df66384e7c5ab7dd (refs/remotes/origin/main)
19:18:55 [Pipeline] stage
19:18:55 [Pipeline] { (Pick the target)
19:18:56 + curl --silent --fail --max-time 5 --output /dev/null http://host.docker.internal:3340/ready
19:18:56 + rm -rf results
19:18:56 + mkdir -p results/login
19:18:56 [Pipeline] stage
19:18:56 [Pipeline] { (Login check)
19:18:57 + docker inspect -f . grafana/k6:2.4.0
19:18:57 $ docker run -t -d -u 1000:1000 --entrypoint= --add-host=host.docker.internal:host-gateway -w /var/jenkins_home/workspace/k6-pipeline --volumes-from 548a591d778ddff9864a471952257ff8718dd6da0b
19:18:58 + QP_USER=default QP_PASSWORD=**** k6 run --quiet ci/tests/login.js
19:18:58      ✓ login is 200
19:18:58      ✓ login returns a token
19:18:58      ✓ ratings is 200 with the token
19:18:58    ✓ checks.........................: 100.00% ✓ 15          ✗ 0 
19:18:58    ✓ http_req_failed................: 0.00%   ✓ 0           ✗ 10
19:18:58 $ docker stop --time=1 b5827a3d3af6eab933c0eaaa3f904c887164de9799e59b71136bb27cafc362d8
19:18:59 [Pipeline] stage
19:18:59 [Pipeline] { (Performance test)
19:18:59 + docker inspect -f . grafana/k6:2.4.0
19:18:59 $ docker run -t -d -u 1000:1000 --entrypoint= --add-host=host.docker.internal:host-gateway -w /var/jenkins_home/workspace/k6-pipeline --volumes-from 548a591d778ddff9864a471952257ff8718dd6da0b
19:19:00 + k6 version
19:19:00 k6 v2.4.0 (commit/dd9395906d, go1.27.3, linux/amd64)
19:19:00 + k6 run --quiet ci/tests/shop.js
19:19:27      ✓ quotes is 200
19:19:27      ✓ pizza is 200
19:19:27      checks.........................: 100.00% ✓ 814       ✗ 0   
19:19:27    ✓ http_req_duration..............: avg=29.02ms min=231.7µs  med=3.6ms   max=107.29ms p(90)=86.79ms p(95)=95.23ms
19:19:27    ✓ http_req_failed................: 0.00%   ✓ 0         ✗ 814 
19:19:27 $ docker stop --time=1 33997bd5422ce58531b27d30e1a918e3123b8b541c45703dc1f4750183bfc71e
19:19:28 [Pipeline] stage
19:19:28 [Pipeline] { (Declarative: Post Actions)
19:19:28 [Pipeline] junit
19:19:28 Recording test results
19:19:28 [Pipeline] publishHTML
19:19:28 [htmlpublisher] Archiving HTML reports...
19:19:28 [htmlpublisher] Archiving at BUILD level /var/jenkins_home/workspace/k6-pipeline/results to k6_20report
19:19:28 [htmlpublisher] Copying recursive using current thread
19:19:28 [Pipeline] plot
19:19:28 Archiving artifacts
19:19:28 Finished: SUCCESS
```

## Assignment solution

```
$ ./reload.sh ; ./run_job.sh k6-assignment-release-check ; ... ENVIRONMENT=staging SIMULATE_SLOW_RELEASE=false ; ... ENVIRONMENT=local SIMULATE_SLOW_RELEASE=true
configuration reloaded
== k6-assignment-release-check #1 finished: SUCCESS
== k6-assignment-release-check #2 finished: SUCCESS
== k6-assignment-release-check #3 finished: FAILURE
```

```
$ console of build 3
19:37:55 Started by user admin
19:37:55 Checking out Revision 6b832cff0b1a17bf0c2a4026f918d6887056801a (refs/remotes/origin/main)
19:37:55 [Pipeline] stage
19:37:55 [Pipeline] { (Declarative: Checkout SCM)
19:37:55 Checking out Revision 6b832cff0b1a17bf0c2a4026f918d6887056801a (refs/remotes/origin/main)
19:37:56 [Pipeline] stage
19:37:56 [Pipeline] { (Target)
19:37:56 + curl --silent --fail --max-time 5 --output /dev/null http://host.docker.internal:3333/ready
19:37:56 + rm -rf results
19:37:56 + mkdir -p results/login
19:37:56 [Pipeline] stage
19:37:56 [Pipeline] { (Login)
19:37:57 + QP_USER=default QP_PASSWORD=**** k6 run --quiet ci/tests/login.js
19:37:57      ✓ login is 200
19:37:57      ✓ login returns a token
19:37:57      ✓ ratings is 200 with the token
19:37:57    ✓ checks.........................: 100.00% ✓ 15         ✗ 0 
19:37:57    ✓ http_req_failed................: 0.00%   ✓ 0          ✗ 10
19:37:57 [Pipeline] stage
19:37:57 [Pipeline] { (Smoke)
19:37:57 + docker inspect -f . grafana/k6:2.4.0
19:37:58 $ docker run -t -d -u 1000:1000 --entrypoint= --add-host=host.docker.internal:host-gateway -w /var/jenkins_home/workspace/k6-assignment-release-check --volumes-from 548a591d778ddff9864a471952
19:37:58 + k6 run --quiet ci/tests/smoke.js
19:38:16      ✓ home is 200
19:38:16      ✓ quotes is 200
19:38:16      ✓ pizza is 200
19:38:16      ✓ pizza has a name
19:38:16    ✓ checks.........................: 100.00% ✓ 92       ✗ 0  
19:38:16    ✗ http_req_duration..............: avg=215.6ms  min=269.77µs med=11.46ms max=801.41ms p(90)=800.96ms p(95)=801.12ms
19:38:16    ✓ http_req_failed................: 0.00%   ✓ 0        ✗ 92 
```

## Screenshots

Taken with headless Chrome on the box (`google-chrome --headless=new --screenshot`, anonymous read access), saved in `screens/`:
`01_dashboard`, `02_freestyle_job`, `03_declarative_console`, `04_docker_agent_console`, `05_reports_job_trend`, `05_reports_failed_build`, `05_reports_test_result`, `05_reports_k6_html_report`, `05_reports_plot`, `06_parameters_job`, `07_credentials_console`, `08_cloud_not_built`, `09_pipeline_job`, `09_pipeline_build`.

## Problems found while running

- A job added to `casc/jobs.groovy` and applied with `docker compose restart jenkins` was written to disk but did not show up in Jenkins (404) until the configuration was reloaded. `ci/jenkins/reload.sh` (JCasC reload endpoint) applies changes reliably and keeps build history.
- `run_job.sh` used to wait ten minutes for a job that does not exist. It now checks first and exits with 2.
- The k6 HTML report is blank in Jenkins with the default Content Security Policy. `init.groovy.d/relax-csp.groovy` fixes it for a local Jenkins; the screenshot `05_reports_k6_html_report.png` shows the rendered report.

## Lane 11 box (i-0xxxxxxxxxxxxxxxx), 2026-11-20: GitLab file RUN locally with gitlab-ci-local 4.64.0
`sudo npm i -g gitlab-ci-local@4.64.0` (4.77.1 needs Node 22; the box has Node 20). In a copy of the repo with
`final/09_gitlab-ci.yml` as `.gitlab-ci.yml` and a git `origin` remote:
```
$ gitlab-ci-local --list
verify-scripts               verify  on_success  false
smoke                        test    on_success  false
$ gitlab-ci-local          (23 s)
smoke  started service image: ghcr.io/grafana/quickpizza-local:latest with aliases: ... quickpizza
smoke  service image: ghcr.io/grafana/quickpizza-local:latest healthcheck passed in 1.2 s
smoke  > k6 v2.4.0 ...
smoke  >    ✓ http_req_duration..............: ... p(95)=88.41ms
smoke  exported artifacts in 366 ms
 PASS  verify-scripts
 PASS  smoke
$ cat results/junit.xml   -> <testsuites tests="3" failures="0"> (one testcase per threshold)
```
