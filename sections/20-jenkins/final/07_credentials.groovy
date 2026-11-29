// Credentials
//
// The login test needs a user name and a password. They must not be in the
// repo, not in the job configuration and not in the console log.
// Jenkins keeps them encrypted in its credential store; the pipeline borrows
// them for one stage.
//
// Job: k6-07-credentials
// Credential used: "quickpizza-user" (Username with password), created in
// Manage Jenkins > Credentials, or as code in ci/jenkins/casc/jenkins.yaml.

pipeline {
    agent any

    options {
        timeout(time: 10, unit: 'MINUTES')
        timestamps()
    }

    environment {
        BASE_URL = "${env.LOCAL_BASE_URL ?: 'http://host.docker.internal:3333'}"
    }

    stages {
        stage('Login test') {
            // ---
            // credentials('id') in an environment block does three things for a
            // "username with password" credential called QP:
            //   QP      = user:password
            //   QP_USR  = the user name
            //   QP_PSW  = the password
            // It is declared on the STAGE, not on the pipeline: the secret exists
            // only where it is needed.
            environment {
                QP = credentials('quickpizza-user')
            }
            steps {
                sh 'rm -rf results && mkdir -p results'

                // ---
                // Hand the two values to k6 as environment variables.
                // SINGLE quotes again. In '...' the shell expands $QP_PSW at run time
                // and Jenkins can mask it. In "..." Groovy would build the command
                // text with the password inside it, and Jenkins prints a warning:
                // "A secret was passed to sh using Groovy String interpolation".
                // Also no `-e QP_PASSWORD=...` flag: flags show up in the process list.
                sh 'QP_USER="$QP_USR" QP_PASSWORD="$QP_PSW" k6 run --quiet ci/tests/login.js'

                // ---
                // Proof of the masking: try to print the secret on purpose.
                // The console shows **** instead. Masking is a safety net for
                // accidents, not permission to echo secrets.
                sh 'echo "the user is $QP_USR and the password is $QP_PSW"'
            }
        }
    }

    // --- keep
    // Publish the results, as in the reports pipeline. Already there, not typed.
    post {
        always {
            junit testResults: 'results/junit.xml', allowEmptyResults: true
        }
    }
}
