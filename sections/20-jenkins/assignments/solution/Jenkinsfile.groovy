// Section 20 assignment - solution: the release check job.
// Job in the course Jenkins: k6-assignment-release-check

pipeline {
    agent any

    options {
        timeout(time: 15, unit: 'MINUTES')
        disableConcurrentBuilds()
        timestamps()
    }

    parameters {
        choice(name: 'ENVIRONMENT', choices: ['local', 'staging'], description: 'Which copy of the app to test')
        booleanParam(name: 'SIMULATE_SLOW_RELEASE', defaultValue: false, description: 'Add 0.8 s per iteration to prove the gate')
    }

    environment {
        TESTID = "${env.BUILD_TAG}"
        INJECT_DELAY = "${params.SIMULATE_SLOW_RELEASE ? '0.8' : ''}"
    }

    stages {
        stage('Target') {
            steps {
                script {
                    def targets = [local: env.LOCAL_BASE_URL, staging: env.STAGING_BASE_URL]
                    env.BASE_URL = targets[params.ENVIRONMENT]
                    if (!env.BASE_URL || env.BASE_URL == 'null') {
                        error "No address configured for environment '${params.ENVIRONMENT}'"
                    }
                }
                sh 'curl --silent --fail --max-time 5 --output /dev/null "$BASE_URL/ready"'
                sh 'rm -rf results && mkdir -p results/login'
            }
        }

        stage('Login') {
            environment {
                QP = credentials('quickpizza-user')
                RESULTS_DIR = 'results/login'
            }
            steps {
                sh 'QP_USER="$QP_USR" QP_PASSWORD="$QP_PSW" k6 run --quiet ci/tests/login.js'
            }
        }

        stage('Smoke') {
            agent {
                docker {
                    image 'grafana/k6:2.4.0'
                    args "--entrypoint='' --add-host=host.docker.internal:host-gateway"
                    reuseNode true
                }
            }
            steps {
                script {
                    // Keep the exit code, so the failure message can say what kind of failure it was.
                    env.K6_EXIT = sh(returnStatus: true, script: 'k6 run --quiet ci/tests/smoke.js').toString()
                    if (env.K6_EXIT != '0') {
                        error "k6 exit code ${env.K6_EXIT}"
                    }
                }
            }
        }
    }

    post {
        always {
            junit testResults: 'results/junit.xml', allowEmptyResults: true
            archiveArtifacts artifacts: 'results/**', allowEmptyArchive: true
        }
        failure {
            script {
                if (env.K6_EXIT == '99') {
                    echo 'Release check failed: a k6 threshold was crossed (exit code 99). The app answered, but too slowly or with errors.'
                } else {
                    echo "Release check failed before or outside the thresholds (k6 exit code: ${env.K6_EXIT ?: 'k6 did not run'})."
                }
            }
        }
    }
}
