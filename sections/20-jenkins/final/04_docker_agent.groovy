// k6 in a Docker agent
//
// So far k6 was installed on the Jenkins machine. Every upgrade means changing
// the server, and every team is stuck with the same version.
// With a Docker agent the Jenkinsfile names the k6 image it wants, and Jenkins
// starts a container of it just for this stage.
//
// Job: k6-04-docker-agent
// Needs: the Docker Pipeline plugin, and a Jenkins that can reach a Docker daemon.

pipeline {
    // ---
    // No global agent. Each stage says where it runs.
    // Stages without Docker would otherwise also start a container for nothing.
    agent none

    options {
        timeout(time: 10, unit: 'MINUTES')
        timestamps()
    }

    environment {
        BASE_URL = "${env.LOCAL_BASE_URL ?: 'http://host.docker.internal:3333'}"
    }

    stages {
        stage('Smoke test in a k6 container') {
            // ---
            // The agent of this stage is a container of the official k6 image,
            // pinned to an exact version. Two arguments are needed:
            //   --entrypoint=''   the image starts `k6` by default. Jenkins needs a
            //                     container that stays alive so it can run our `sh`
            //                     steps inside it. An empty entrypoint allows that.
            //   --add-host        makes host.docker.internal resolve on Linux.
            // Jenkins mounts the workspace into the container at the same path,
            // so the scripts and the results folder are simply there.
            agent {
                docker {
                    image 'grafana/k6:2.4.0'
                    args "--entrypoint='' --add-host=host.docker.internal:host-gateway"
                }
            }
            steps {
                // ---
                // Same commands as before. Only the place changed.
                // `k6 version` in the log is the proof that the container's k6 ran,
                // not the one installed on the Jenkins machine.
                sh 'k6 version'
                sh 'rm -rf results && mkdir -p results'
                sh 'k6 run --quiet ci/tests/smoke.js'
            }
            // ---
            // Archive inside the stage, while its workspace is still in reach.
            // With `agent none` there is no workspace at the pipeline level,
            // so a top-level `post` could not see the files.
            post {
                always {
                    archiveArtifacts artifacts: 'results/**', allowEmptyArchive: true
                }
            }
        }
    }
}
