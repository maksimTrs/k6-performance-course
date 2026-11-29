# Installing Jenkins in Docker (and Java, on camera)

## intro
Jenkins is a Java program. We will not install it on the machine. It runs in a container that brings its own Java 21, already configured: admin user, plugins, credentials and the jobs of this section. You need Docker running, and the QuickPizza app from the earlier sections on port 3333.

## cmd: java -version
You do not need Java for Jenkins in Docker, but we use Java 21 for SlowShop anyway, so check that it answers with version 21.

## cmd: docker version --format '{{.Server.Version}}'
Docker must be running; this prints the version of the Docker engine and fails if the engine is not reachable.

## cmd: cd ci/jenkins && ls
This folder is the whole Jenkins: a Dockerfile, a list of plugins, a compose file and a casc folder with the configuration as code.

## cmd: cat plugins.txt
These are the plugins the image installs while it is built, so Jenkins never has to download anything when it starts.

## cmd: cat casc/jenkins.yaml
This file replaces the setup wizard: the admin user, two credentials, a few global variables, and a pointer to the script that creates our jobs.

## cmd: cp .env.example .env
Passwords and tokens live in a file that is not committed; copy the example and change the admin password if you like.

## cmd: ./up.sh
This builds the image, starts Jenkins on port 8090 and waits until the login page answers; the first build takes a few minutes because it downloads the plugins.

## cmd: docker compose ps
Two containers are running: Jenkins itself, and a second copy of QuickPizza on port 3340 that we will call staging later.

## cmd: curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8090/login
A 200 here means Jenkins has finished starting; open http://localhost:8090 in the browser and log in with the admin user from the .env file.

## cmd: docker compose exec jenkins java -version
This is the Java inside the container, version 21, the one Jenkins really runs on.

## cmd: docker compose exec jenkins k6 version
The image also carries k6 2.4.0, so a simple job can call k6 directly.

## cmd: docker compose exec jenkins docker version --format '{{.Server.Version}}'
The Jenkins container can talk to the Docker engine of your machine, which we need for the Docker agent lesson.

## cmd: ./run_job.sh k6-02-freestyle
A first build from the terminal: it runs the smoke test against QuickPizza and ends with SUCCESS.

## cmd: docker compose down
This stops Jenkins but keeps the volume with jobs and build history; add -v only when you want to start from zero.

## outro
Jenkins is up on port 8090, configured from files in the repo. Nothing was clicked, so you can throw it away and get the same Jenkins back in a minute. In the next lesson we look at the first job by hand: a freestyle job that runs k6.
