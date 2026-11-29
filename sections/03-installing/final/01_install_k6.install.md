# Installing k6 on macOS, Windows, Linux, Docker

Target version: k6 v2.4.0. Sources: https://grafana.com/docs/k6/latest/set-up/install-k6/ (fetched 2026-11-18),
Homebrew formula `k6` (2.4.0 on 2026-11-18), winget package `GrafanaLabs.k6` (2.4.0 on 2026-11-18).

Verification status of every command is in the HTML comment under it:
`RUN` = executed on the build box (Linux commands in a fresh `ubuntu:24.04` container), output in `../RUNLOG.md`.
`NOT RUN` = copied from the official documentation; no macOS or Windows machine was used.

## intro
k6 is one program with no runtime to install first. Pick the block for your operating system, run it, and finish with the version check at the end. We need version 2.4 or newer for this course.

## cmd: brew install k6
On macOS, Homebrew downloads the k6 program and puts it on your path.
<!-- macOS. NOT RUN. Official docs. Formula version checked: 2.4.0. -->

## cmd: winget install k6 --source winget
On Windows, the Windows Package Manager installs the official k6 package; open a new terminal afterwards so the path is refreshed.
<!-- Windows. NOT RUN. Official docs. Package GrafanaLabs.k6 2.4.0 exists in winget-pkgs. Alternative from the docs: choco install k6, or the MSI installer from the k6 releases page. -->

## cmd: sudo apt-get update
On Ubuntu or Debian, first refresh the package list.
<!-- Linux. RUN in ubuntu:24.04, exit 0. -->

## cmd: sudo apt-get install -y curl gpg
We need curl to download the k6 signing key and gpg to convert it; most desktops already have both.
<!-- Linux. RUN, exit 0. A minimal Ubuntu has neither; the docs assume they exist. -->

## cmd: curl -fsSL https://dl.k6.io/key.gpg | sudo gpg --dearmor -o /usr/share/keyrings/k6-archive-keyring.gpg
This saves the key that proves the k6 packages really come from Grafana.
<!-- Linux. RUN, exit 0. -->

## cmd: echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
This tells apt where the k6 package repository is.
<!-- Linux. RUN, exit 0. -->

## cmd: sudo apt-get update
Refresh the package list again so apt sees the new repository.
<!-- Linux. RUN, exit 0. -->

## cmd: sudo apt-get install -y k6
Now apt installs k6, and later a normal system update keeps it current.
<!-- Linux. RUN, exit 0. Installed k6 2.4.0. Fedora and CentOS use: sudo dnf install https://dl.k6.io/rpm/repo.rpm then sudo dnf install k6 (NOT RUN). -->

## cmd: k6 version
On every operating system, check the version; it must say v2.4.0 or newer.
<!-- RUN. Output: k6 v2.4.0 (commit/dd9395906d, go1.26.11, linux/amd64) -->

## cmd: docker pull grafana/k6
The fourth way is Docker, with nothing installed on your machine except Docker itself; this downloads the official image.
<!-- RUN on the box. Image grafana/k6:latest is 2.4.0, 111 MB. -->

## cmd: docker run --rm grafana/k6 version
Running the image with the word version proves it works.
<!-- RUN on the box. Output: k6 v2.4.0 (commit/dd9395906d, go1.27.3, linux/amd64) -->

## cmd: docker run --rm -i --network host grafana/k6 run - < 08_first_test.js
To run a script with the image, send the file on standard input; the dash means read the script from there.
<!-- RUN on the box against QuickPizza, 1 iteration, status 200. --network host makes "localhost" inside the container mean your machine. It works on Linux. On Docker Desktop for macOS and Windows use the address host.docker.internal instead of localhost (NOT RUN). -->

## cmd: docker run --rm --network host -v "$PWD":/scripts grafana/k6 run /scripts/08_first_test.js
When a script reads other files, mount the folder instead, so k6 inside the container can see all of them.
<!-- RUN on the box, exit 0. -->

## outro
You now have k6 2.4 on your machine or in Docker. The rest of the course types `k6 run`; if you chose Docker, replace it with the docker run line. Next we set up the editor so it knows the k6 functions.
