# Section 11 helpers.  make  shows the list.
PROJECT ?= protolab
K6      ?= k6

.DEFAULT_GOAL := help
.PHONY: help up down ps k6-custom

help: ## Show this list
	@grep -E '^[a-zA-Z0-9_-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  %-11s %s\n", $$1, $$2}'

up: ## Start the local servers (GraphQL/signing 18201, gRPC 18210, Redis 18220, Postgres 18221, Kafka 18222)
	cd servers && docker compose -p $(PROJECT) up -d --build

down: ## Stop them and delete their data
	cd servers && docker compose -p $(PROJECT) down -v

ps: ## What is running
	cd servers && docker compose -p $(PROJECT) ps

k6-custom: ## Build final/08_xk6/k6-custom with xk6 (needs Go, xk6 and gcc): our checksum extension + xk6-kafka
	cd final/08_xk6 && CGO_ENABLED=1 xk6 build v2.4.0 \
	  --with xk6-checksum=./checksum \
	  --with github.com/mostafa/xk6-kafka/v2@v2.2.0 \
	  --output ./k6-custom
