# Recording a flow with k6 Studio 2.0

Verified on the build box (Ubuntu 24.04, Xvfb display :7) with k6 Studio **2.1.3** (released 12 Nov 2026) and
Google Chrome 157. Screenshots of every step are in `10_studio/screens/`.
Files Studio produced are in `10_studio/` (see `11_studio_rules.md` for what each one is).

## intro
k6 Studio is a free desktop app from Grafana. It opens a browser, records what you do through a built-in proxy,
and turns the recording into a k6 script. In this lesson we install it, record a QuickPizza flow (log in, order a
pizza, rate it) and get two scripts out of one recording: a browser test and a protocol test.

## cmd: curl -sLO https://github.com/grafana/k6-studio/releases/download/v2.1.3/k6-studio_2.1.3_amd64.deb
Linux: download the .deb from the releases page of github.com/grafana/k6-studio. On macOS take the .dmg, on Windows the Setup.exe: same page, same version.

## cmd: sudo apt-get install -y ./k6-studio_2.1.3_amd64.deb
Install it with apt so the libraries it needs come with it. The app lands in /usr/lib/k6-studio and brings its own k6 binary for validation runs.

## cmd: echo "127.0.0.1 quickpizza.test" | sudo tee -a /etc/hosts
This line is the trap of the whole lesson. Chrome never sends requests for `localhost` through a proxy, so a recording of http://localhost:3333 has browser clicks but NO requests from the app. Give the app a real-looking name and record that instead. (Windows: add the same line to C:\Windows\System32\drivers\etc\hosts.)

## cmd: k6-studio
Start Studio. No account and no login are needed for recording. On a server without a screen, give it a virtual one first: `Xvfb :7 -screen 0 1920x1080x24 &` then `DISPLAY=:7 k6-studio`.

## cmd: (in Studio) Record flow > Starting URL: http://quickpizza.test:3333 > Start recording
Studio starts its proxy on port 6000 and opens Chrome through it. Leave "Capture browser events" ticked: that is what later becomes a browser test.

## cmd: (in the recorded Chrome) Login > username default, password 12345678 > Sign in > open http://quickpizza.test:3333/ > Pizza, Please! > Love it!
Do the journey once, slowly, like a real user. Say "No thanks" when Chrome offers to save the password.

## cmd: (in Studio) Stop recording
The recording is saved as a HAR file in ~/k6-studio/Recordings. The Requests tab lists what the app sent (static assets are hidden behind a switch), the Browser events tab lists your clicks and typing.

## cmd: (in Studio) Create test > Browser test > Validate > Export script
Studio turns the browser events into a k6 browser script with role and label locators, runs it once with its own k6 to check it (Validate), and saves a .js file in ~/k6-studio/Scripts.

## cmd: K6_BROWSER_HEADLESS=true k6 run 10_studio/studio_browser_recorded.js
The exported file is a normal k6 script. It runs with plain k6, with no Studio installed.

## outro
One recording, no code typed, and we have a working browser test. It has no checks, no thresholds and the test data
is hard-coded: recording gives you a first draft, not a finished test. In the next lesson we build the protocol-level
test from the same recording and fix exactly those things with rules.

## notes for the instructor (verified facts)
- Works WITHOUT a Grafana Cloud login: install, record (HTTP + browser events), browser test builder, HTTP test
  generator with manual rules, test options (load profile, think time, thresholds), test data variables, Validate,
  export script, debug an existing script.
- NEEDS a Grafana Cloud sign-in (Studio shows a "Sign in to Grafana Cloud" panel): "Configure with Assistant"
  (the guided setup: Hosts > Autocorrelation > Parameterization > Thresholds > Test run, marked Experimental),
  the "Autocorrelate" button, and "Run in Grafana Cloud".
- Recording `http://localhost:3333` captured 9 browser events and 0 QuickPizza requests (only Chrome's own calls
  to google.com). Recording through a non-loopback name captured 23 requests. This was verified with the box's
  private IP; that Chrome sends a hosts-file alias through the proxy was verified separately with headless Chrome
  (`--proxy-server`), the full Studio recording was not repeated with the alias.
- The first screenshot after launch on Xvfb can be black for a few seconds. The window appears after about 10 s.
