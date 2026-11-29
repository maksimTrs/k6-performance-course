// Jenkinsfile: declarative pipeline
//
// The freestyle job lives in Jenkins. If the server is lost, so is the job.
// A Jenkinsfile lives in the repo, next to the tests: it is reviewed, versioned
// and it comes back with a `git clone`.
//
// Job: k6-03-declarative  (Pipeline script from SCM, this file as the script path)

// ---
// Every declarative pipeline is one `pipeline { }` block.
// `agent any` means: run on any machine Jenkins has. Ours has one, the built-in node.
// Jenkins checks out the repo by itself before the first stage, because the
// job is "Pipeline script from SCM".


    // ---
    // Rules for the whole run.
    // timeout: a hung test must not hold an executor all night.
    // disableConcurrentBuilds: two load tests against one app at the same time
    // slow each other down, and both results are wrong.


    // ---
    // Variables for every stage. LOCAL_BASE_URL is a global Jenkins variable;
    // env.X ?: 'default' gives a fallback when it is not defined.
    // BUILD_TAG is unique per build, a good test id.

        // ---
        // Stage 1: prove the tools and the target are there, before testing.
        // If the app is down, the build fails here with a clear reason,
        // not later with a wall of connection errors.


        // ---
        // Stage 2: the test. The single quotes matter: with '...' the shell reads
        // $BASE_URL from the environment. With "..." Groovy would paste the value
        // into the command text first, which is how secrets end up in logs.
        // k6 exits with 99 on a crossed threshold, the `sh` step fails,
        // the stage goes red and the later stages are skipped.


    // ---
    // `post` runs after the stages. `always` runs no matter how they ended,
    // which is exactly when you need the result files.
