# Building a custom binary with xk6

## intro
Automatic loading covers the extensions in the registry. For anything else, a community extension like Kafka or an extension you wrote yourself, you build your own k6 binary. The tool is xk6, and it needs Go. We install Go, install xk6, build a k6 that contains our own small extension, and then add Kafka to it. Run the build commands inside the folder `final/08_xk6`.

## cmd: curl -sLO https://go.dev/dl/go1.25.4.linux-amd64.tar.gz
Download Go from go.dev; on macOS use `brew install go`, on Windows the installer from the same page.

## cmd: sudo rm -rf /usr/local/go && sudo tar -C /usr/local -xzf go1.25.4.linux-amd64.tar.gz
Unpack it to /usr/local/go, replacing any older Go that was there.

## cmd: export PATH=$PATH:/usr/local/go/bin:$HOME/go/bin
Put Go, and the folder where Go installs tools, on the path; add this line to your shell profile to keep it.

## cmd: go version
Check that Go answers; xk6 downloads a newer Go toolchain by itself if k6 needs one.

## cmd: go install go.k6.io/xk6/cmd/xk6@latest
Install xk6; it is a normal Go program and lands in ~/go/bin.

## cmd: xk6 version
Check that xk6 is on the path.

## cmd: xk6 build v2.4.0 --with xk6-checksum=./checksum --output ./k6-custom
Build k6 version 2.4.0 with one extension: the name before the equals sign is the Go module, the path after it is our local folder.

## cmd: ./k6-custom version
The custom binary lists its extensions: xk6-checksum, with the import name k6/x/checksum.

## cmd: ./k6-custom run 08_custom_binary_test.js
Run the test with the custom binary; the script imports k6/x/checksum and the check on the CRC32 of hello passes.

## cmd: k6 run 08_custom_binary_test.js
The standard k6 fails on the same script with "unknown dependency", because no registry knows our extension.

## cmd: CGO_ENABLED=1 xk6 build v2.4.0 --with xk6-checksum=./checksum --with github.com/mostafa/xk6-kafka/v2@v2.2.0 --output ./k6-custom
Add the Kafka extension with a pinned version; it wraps a C library, so the build needs CGO and a C compiler (gcc), and the module path ends in /v2 because the plain path is the old version that is not active in k6 v2.

## cmd: ./k6-custom version
Now two extensions are listed, each with its version, and this output is what you save with your test results.

## cmd: ./k6-custom run ../06_kafka.js
The Kafka test (06_kafka.js) now runs: it produces and consumes order events on the local broker.

## cmd: docker run --rm -u "$(id -u):$(id -g)" -v "${PWD}:/xk6" -e CGO_ENABLED=1 grafana/xk6 build v2.4.0 --with github.com/mostafa/xk6-kafka/v2@v2.2.0 --output ./k6-docker
The same build with no Go on your machine: the grafana/xk6 image has Go and a C compiler inside, and writes a Linux binary into the current folder.

## outro
Three things to keep. First, automatic loading for registry extensions, xk6 for everything else. Second, pin the k6 version and every extension version in the build command, and keep that command in a Makefile or the pipeline, so the binary can be rebuilt. Third, a custom binary is a build artifact: build it once in CI, store it, and run every test with that one file.
