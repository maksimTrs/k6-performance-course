// Publishing HTML and JUnit reports, trend graphs
//
// Three reports from one run, each for a different reader:
//   HTML report  the k6 dashboard as a page on the build       (HTML Publisher plugin)
//   JUnit        one "test" per threshold, with a trend graph  (JUnit plugin)
//   Plot         p95 and average over the last builds          (Plot plugin)
//
// Job: k6-05-reports. Build it several times: a trend needs more than one point.
// Parameter INJECT_DELAY=0.8 makes one build slow, so the graphs have something to show.

pipeline {
    agent any

    options {
        timeout(time: 10, unit: 'MINUTES')
        timestamps()
    }

    // --- keep
    // One demo parameter, explained with the parameters pipeline. Already there, not typed.
    parameters {
        string(name: 'INJECT_DELAY', defaultValue: '', description: 'Seconds of extra delay per iteration, e.g. 0.8. Empty = normal.')
    }

    // ---
    // Ask k6 for the HTML report through environment variables.
    // PORT=-1 switches the live dashboard port off (a build has no viewer),
    // PERIOD=1s makes a short test produce enough points for the report,
    // EXPORT is the file k6 writes when the test ends.
    environment {
        BASE_URL = "${env.LOCAL_BASE_URL ?: 'http://host.docker.internal:3333'}"
        TESTID = "${env.BUILD_TAG}"
        INJECT_DELAY = "${params.INJECT_DELAY ?: ''}"
        K6_WEB_DASHBOARD = 'true'
        K6_WEB_DASHBOARD_PORT = '-1'
        K6_WEB_DASHBOARD_PERIOD = '1s'
        K6_WEB_DASHBOARD_EXPORT = 'results/report.html'
    }

    stages {
        // ---
        // The test stage is unchanged. The script's handleSummary() also writes
        // results/junit.xml and results/plot.csv, see ci/tests/lib/report.js.
        stage('Smoke test') {
            steps {
                sh 'rm -rf results && mkdir -p results'
                sh 'k6 run --quiet ci/tests/smoke.js'
            }
        }
    }

    post {
        always {
            // ---
            // JUnit: Jenkins reads the XML and shows "Test Result" on the build,
            // plus a trend graph on the job page after the second build.
            // Each threshold is one test case, so the graph shows WHICH limit broke.
            junit testResults: 'results/junit.xml', allowEmptyResults: true

            // ---
            // HTML Publisher: adds a "k6 report" link to the build and the job.
            // keepAll keeps the report of every build, not only the last one.
            // If the page comes up blank, it is Jenkins' Content Security Policy
            // blocking JavaScript; see ci/jenkins/init.groovy.d/relax-csp.groovy.
            publishHTML(target: [
                reportName: 'k6 report',
                reportDir: 'results',
                reportFiles: 'report.html',
                keepAll: true,
                alwaysLinkToLastBuild: true,
                allowMissing: true
            ])

            // ---
            // Plot: a line chart across builds from a tiny CSV
            // (one header row, one row of numbers). This is the picture that
            // answers "is it getting slower?" without leaving Jenkins.
            plot csvFileName: 'k6-response-times.csv',
                 group: 'k6',
                 title: 'Response time per build',
                 yaxis: 'milliseconds',
                 style: 'line',
                 numBuilds: '30',
                 csvSeries: [[file: 'results/plot.csv', inclusionFlag: 'OFF', displayTableFlag: false, exclusionValues: '', url: '']]

            archiveArtifacts artifacts: 'results/**', allowEmptyArchive: true
        }
    }
}
