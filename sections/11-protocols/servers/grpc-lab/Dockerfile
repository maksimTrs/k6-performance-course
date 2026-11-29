# Build stage: generate Go code from the proto file, then compile one static binary.
FROM golang:1.25-bookworm AS build
RUN apt-get update && apt-get install -y --no-install-recommends protobuf-compiler && rm -rf /var/lib/apt/lists/*
RUN go install google.golang.org/protobuf/cmd/protoc-gen-go@v1.36.8 \
 && go install google.golang.org/grpc/cmd/protoc-gen-go-grpc@v1.5.1
WORKDIR /src
COPY go.mod ./
COPY proto ./proto
RUN mkdir -p trackerpb && protoc -I proto \
      --go_out=trackerpb --go_opt=paths=source_relative \
      --go-grpc_out=trackerpb --go-grpc_opt=paths=source_relative \
      proto/tracker.proto
COPY main.go ./
RUN go mod tidy && CGO_ENABLED=0 go build -o /grpc-lab .

FROM gcr.io/distroless/static-debian12
COPY --from=build /grpc-lab /grpc-lab
ENV PORT=18210
EXPOSE 18210
USER nonroot
ENTRYPOINT ["/grpc-lab"]
