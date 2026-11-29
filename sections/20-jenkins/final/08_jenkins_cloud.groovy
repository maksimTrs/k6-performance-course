// Jenkins plus Grafana Cloud k6
//
// Jenkins still starts the test and still decides pass or fail. Grafana Cloud
// keeps the results: every build gets a shareable page with graphs and history.
//
// NEEDS YOUR OWN ACCOUNT. Before the first build:
//   1. Grafana Cloud > Testing & synthetics > Performance > Settings > Access:
//      create a k6 API token, note your stack id.
//   2. Put them into ci/jenkins/.env (K6_CLOUD_TOKEN, K6_CLOUD_STACK_ID) and run
//      `docker compose up -d` again in ci/jenkins.
// Without a token this pipeline stops in the first stage and marks the build
// as "not built", on purpose.
//
// Job: k6-08-cloud
//
// Optional: K6_CLOUD_PROJECT_ID (a global variable) picks the project; empty = the stack's default project.

pipeline {
    agent any

    options {
        timeout(time: 15, unit: 'MINUTES')
        timestamps()
    }

    environment {
        BASE_URL = "${env.LOCAL_BASE_URL ?: 'http://host.docker.internal:3333'}"
        TESTID = "${env.BUILD_TAG}"
    }

    stages {
        // ---
        // Guard: is there a real token? The placeholder in .env.example is "not-set".
        // withCredentials binds a "secret text" credential to a variable for the
        // length of the block. We compare it in the shell and never print it.
        stage('Check the cloud settings') {
            steps {
                withCredentials([string(credentialsId: 'k6-cloud-token', variable: 'K6_CLOUD_TOKEN')]) {
                    script {
                        def ready = sh(returnStatus: true, script: '[ "$K6_CLOUD_TOKEN" != "not-set" ] && [ "$K6_CLOUD_STACK_ID" != "not-set" ]') == 0
                        if (!ready) {
                            currentBuild.result = 'NOT_BUILT'
                            error 'No Grafana Cloud token or stack id configured. See the header of this file.'
                        }
                    }
                }
            }
        }

        // ---
        // The cloud run. `k6 cloud run --local-execution` means:
        // the load is generated HERE, on the Jenkins machine, so it can reach an
        // app on a private network; only the metrics travel to Grafana Cloud.
        // k6 reads the token and the stack from two environment variables:
        //   K6_CLOUD_TOKEN      the credential
        //   K6_CLOUD_STACK_ID   which Grafana Cloud stack (required since k6 v2)
        // No `k6 cloud login` in CI: login writes the token to a config file on
        // the agent's disk, where the next job could read it.
        // `k6 cloud run` does not pass the machine's environment into the script,
        // so BASE_URL goes in explicitly with -e.
        stage('Run k6, stream to Grafana Cloud') {
            steps {
                withCredentials([string(credentialsId: 'k6-cloud-token', variable: 'K6_CLOUD_TOKEN')]) {
                    sh 'rm -rf results && mkdir -p results'
                    sh 'k6 cloud run --local-execution --quiet -e BASE_URL="$BASE_URL" ci/tests/smoke.js'
                }
            }
        }
    }

    // ---
    // The exit codes are the same as for a local run: 99 for a crossed threshold.
    // Two extra ones exist for tests that run INSIDE the cloud (plain `k6 cloud run`):
    // 97 = the cloud run failed, 98 = k6 lost contact with the cloud run.
    post {
        always {
            archiveArtifacts artifacts: 'results/**', allowEmptyArchive: true
        }
    }
}
