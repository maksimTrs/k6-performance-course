// Runs once at every Jenkins start.
//
// Jenkins serves files from a job (HTML Publisher reports, archived artifacts)
// with a strict Content Security Policy: no JavaScript, no inline styles.
// The k6 HTML report is a single page that is ALL JavaScript, so with the
// default policy it shows up as an empty white page. That is the number one
// "my k6 report is blank in Jenkins" question.
//
// This relaxed policy is acceptable for a local training Jenkins where you wrote
// every report yourself. On a shared Jenkins use the proper fix instead:
// Manage Jenkins > System > "Resource Root URL" (reports are then served from a
// second domain and the default policy can stay strict).
System.setProperty(
    'hudson.model.DirectoryBrowserSupport.CSP',
    "sandbox allow-scripts allow-same-origin; default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:;"
)
