// Parameters: pick the test type and environment
//
// One job, a form in front of it: "Build with Parameters".
// The person who starts the build picks WHAT to run and WHERE. The Jenkinsfile
// turns those two words into a k6 run.
//
// Job: k6-06-parameters
// Trap: Jenkins learns the parameters by RUNNING the Jenkinsfile once. The very
// first build of a new job has no form yet and uses the default values.

pipeline {
    agent any

    options {
        timeout(time: 30, unit: 'MINUTES')
        disableConcurrentBuilds()
        timestamps()
    }

    // ---
    // The form. `choice` is a dropdown: the first entry is the default, and
    // nobody can type "prod" by accident. TIME_SCALE is a course helper that
    // shrinks the long test shapes so a load test fits into a lesson.


    // ---
    // Parameters arrive as `params.NAME`. Put them into the environment once,
    // so the shell steps below can read them like any other variable.

        // ---
        // Translate the environment NAME into an address, in one place.
        // The addresses are global Jenkins variables, not text in this file,
        // so moving staging to a new host does not need a commit.
        // An unknown name stops the build: never fall back to a default target.


        // ---
        // The run. The script ci/tests/shop.js reads TEST_TYPE and holds the
        // stages and thresholds for each type. The pipeline does not pass
        // --vus or --duration: the test shape belongs to the test, not to the form.


    // --- keep
    // Publish the results, as in the reports pipeline. Already there, not typed.
    post {
        always {
            junit testResults: 'results/junit.xml', allowEmptyResults: true
            archiveArtifacts artifacts: 'results/**', allowEmptyArchive: true
        }
    }
}
