# Docker Desktop and Git

Sources: https://docs.docker.com/engine/install/ubuntu/ (fetched 2026-11-18), https://docs.docker.com/desktop/,
Homebrew cask `docker-desktop` 4.99.0, winget `Docker.DockerDesktop` 4.99.0, `Git.Git`.

## intro
Every application we test in this course runs in a container, and so does the monitoring stack, so Docker is required. Git downloads the course files and, later, drives the CI pipelines.

## cmd: brew install --cask docker-desktop
On macOS, Homebrew installs Docker Desktop; start it once from Applications and wait for the whale icon to stop moving.
<!-- macOS. NOT RUN. The cask was renamed from "docker" to "docker-desktop"; the current name was checked. -->

## cmd: winget install -e --id Docker.DockerDesktop
On Windows, winget installs Docker Desktop; it uses WSL 2 and asks for a restart.
<!-- Windows. NOT RUN. Package id exists. -->

## cmd: sudo apt-get install -y ca-certificates curl
On Ubuntu we install Docker Engine from Docker's own repository; these two packages are needed to add it.
<!-- Linux. RUN in ubuntu:24.04, exit 0. -->

## cmd: sudo install -m 0755 -d /etc/apt/keyrings
Create the folder where apt keeps repository keys.
<!-- Linux. RUN, exit 0. -->

## cmd: sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
Download Docker's signing key.
<!-- Linux. RUN, exit 0. -->

## cmd: sudo chmod a+r /etc/apt/keyrings/docker.asc
Make the key readable for apt.
<!-- Linux. RUN, exit 0. -->

## cmd: printf "Types: deb\nURIs: https://download.docker.com/linux/ubuntu\nSuites: $(. /etc/os-release && echo "${UBUNTU_CODENAME:-$VERSION_CODENAME}")\nComponents: stable\nArchitectures: $(dpkg --print-architecture)\nSigned-By: /etc/apt/keyrings/docker.asc\n" | sudo tee /etc/apt/sources.list.d/docker.sources
Add the Docker repository for your Ubuntu release and processor type.
<!-- Linux. RUN, exit 0. Wrote Suites: noble, Architectures: amd64. The Docker docs write the same file with a here-document (sudo tee ... <<EOF); this one-line printf produces identical content. -->

## cmd: sudo apt-get update
Refresh the package list.
<!-- Linux. RUN, exit 0. -->

## cmd: sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
Install the engine, the command line tool and the compose plugin.
<!-- Linux. RUN, exit 0, 19 s. -->

## cmd: sudo usermod -aG docker $USER
Allow your user to run docker without sudo; log out and in again for it to take effect.
<!-- Linux. NOT RUN in the container (it runs as root). From https://docs.docker.com/engine/install/linux-postinstall/. The build box user is already in the docker group. -->

## cmd: docker --version && docker compose version
On every operating system, check both the engine and compose.
<!-- RUN. Output: Docker version 29.10.0, build fdd4b8e / Docker Compose version v5.8.0 -->

## cmd: docker run --rm hello-world
Run the smallest possible container; the message Hello from Docker means everything works.
<!-- RUN on the build box (a container cannot start its own Docker daemon). Output: Hello from Docker! -->

## cmd: brew install git
On macOS, install Git with Homebrew.
<!-- macOS. NOT RUN. Formula git 2.56.1. -->

## cmd: winget install -e --id Git.Git
On Windows, install Git for Windows, which also gives you the Git Bash terminal.
<!-- Windows. NOT RUN. Package id exists. -->

## cmd: sudo apt-get install -y git
On Ubuntu, Git is in the standard repository.
<!-- Linux. RUN, exit 0. -->

## cmd: git --version
Check it.
<!-- RUN. Output: git version 2.43.0 -->

## outro
Docker runs the applications and Git moves the code. If `docker run hello-world` fails with a permission error on Linux, you skipped the usermod step or did not log in again.
