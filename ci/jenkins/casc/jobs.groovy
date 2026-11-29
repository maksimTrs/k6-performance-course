// Job DSL: every job of Section 20, created at Jenkins start-up.
// Loaded by casc/jenkins.yaml (`jobs: - file: /casc/jobs.groovy`).
//
// The lessons build these jobs by hand in the UI first. This file is the same
// result as code, so a fresh Jenkins already has them.

def repoUrl = System.getenv('COURSE_REPO_URL') ?: 'file:///course'
def repoBranch = System.getenv('COURSE_REPO_BRANCH') ?: 'main'

// a freestyle job: check out, run one shell step, keep the files.
job('k6-02-freestyle') {
    description('freestyle job: one shell step that runs the k6 smoke test.')
    logRotator { numToKeep(20) }
    scm {
        git {
            remote { url(repoUrl) }
            branch("*/${repoBranch}")
        }
    }
    wrappers { timestamps() }
    steps {
        shell('bash sections/20-jenkins/final/02_freestyle_build_step.sh')
    }
    publishers {
        archiveArtifacts {
            pattern('results/**')
            allowEmpty(true)
        }
    }
}

// One pipeline job per lesson Jenkinsfile, loaded from the repo.
def pipelines = [
    'k6-03-declarative' : ['sections/20-jenkins/final/03_jenkinsfile_declarative.groovy', 'declarative pipeline'],
    'k6-04-docker-agent': ['sections/20-jenkins/final/04_docker_agent.groovy', 'k6 in a Docker agent'],
    'k6-05-reports'     : ['sections/20-jenkins/final/05_reports.groovy', 'HTML and JUnit reports, trend graphs'],
    'k6-06-parameters'  : ['sections/20-jenkins/final/06_parameters.groovy', 'parameters: test type and environment'],
    'k6-07-credentials' : ['sections/20-jenkins/final/07_credentials.groovy', 'credentials'],
    'k6-08-cloud'       : ['sections/20-jenkins/final/08_jenkins_cloud.groovy', 'Jenkins plus Grafana Cloud k6 (needs an account)'],
    'k6-pipeline'       : ['ci/jenkins/Jenkinsfile', 'The complete course pipeline: parameters, Docker agent, reports, gate'],
    'k6-assignment-release-check': ['sections/20-jenkins/assignments/solution/Jenkinsfile.groovy', 'Section 20 assignment - solution'],
]

pipelines.each { name, cfg ->
    pipelineJob(name) {
        description(cfg[1])
        logRotator { numToKeep(30) }
        definition {
            // "Pipeline script from SCM": Jenkins reads the Jenkinsfile from the repo
            // on every build, so the pipeline is versioned with the tests.
            cpsScm {
                scm {
                    git {
                        remote { url(repoUrl) }
                        branch("*/${repoBranch}")
                    }
                }
                scriptPath(cfg[0])
                lightweight(false)
            }
        }
    }
}
