# Running QuickPizza locally and touring it

Sources: https://github.com/grafana/quickpizza README (fetched 2026-11-18). More notes, the compose file and the
API cheat sheet are in `apps/quickpizza/`.

## intro
QuickPizza is the application we test for the first half of the course. It is the official k6 demo: a web page that suggests a pizza, with a real API behind it. It runs on your machine in one container, so we can load it as hard as we like.

## cmd: docker run -d --name quickpizza --restart unless-stopped -p 3333:3333 ghcr.io/grafana/quickpizza-local:latest
Start QuickPizza in the background and publish it on port 3333.
<!-- RUN on the build box, exit 0. This is the shared instance the whole course build uses. -->

## cmd: docker ps --filter name=quickpizza
Check the container is up.
<!-- RUN. -->

## cmd: curl -i http://localhost:3333/ready
Ask the readiness endpoint; 200 OK means the application is ready for requests.
<!-- RUN. Output: HTTP/1.1 200 OK with an empty body. -->

## cmd: open http://localhost:3333
Open the page in a browser and press the Pizza, Please! button a few times; each click is one call to the API.
<!-- NOT RUN in a browser by the build agent; the page answered HTTP 200 to curl. "open" is the macOS command; on Linux use xdg-open, on Windows use start. Tour on camera: the Pizza button, the rating buttons, Login (default / 12345678), the Advanced toggle. -->

## cmd: docker logs --tail 5 quickpizza
The application logs every request as one JSON line; here you see the calls the page just made, with status and time.
<!-- RUN. Each line has httpRequest.method, httpRequest.path, httpResponse.status and httpResponse.elapsed. Clicking the button shows POST /api/pizza. -->

## cmd: curl -s http://localhost:3333/api/quotes
The same API answers without the page; this is what k6 will talk to.
<!-- RUN. Output: {"quotes":["\"Pizza makes anything possible...\" - Ernest Hemingway", ...]} -->

## cmd: docker stats --no-stream quickpizza
One last look: how much CPU and memory the application uses while idle, a number we will watch during tests.
<!-- RUN. About 16 MB and 0 % CPU when idle. -->

## cmd: docker restart quickpizza
A restart wipes its in-memory database, which gives every test the same clean start.
<!-- RUN (on the private copy on the box, not the shared one). Ready again in about 2 s. -->

## outro
QuickPizza is running on localhost 3333 and will start again by itself after a reboot. Stop it with `docker stop quickpizza` and remove it with `docker rm -f quickpizza`. Next we read its API contract.
