# One front door for the framework. `make` or `make help` lists everything.
# Variables come from .env if it exists, and can be overridden: make run PROFILE=load

-include .env
ENV        ?= local
PROFILE    ?= smoke
TIME_SCALE ?= 1
APP        ?= quickpizza
TEST       ?= tests/quickpizza.test.ts
TESTID     ?= $(notdir $(basename $(TEST)))-$(PROFILE)-$(shell date +%Y%m%d-%H%M%S)
K6         ?= k6
K6_ENV      = -e ENV=$(ENV) -e PROFILE=$(PROFILE) -e TIME_SCALE=$(TIME_SCALE) -e TESTID=$(TESTID)

.DEFAULT_GOAL := help
.PHONY: help install smoke run pizza shop inspect profiles check typecheck lint format bundle run-bundle hooks clean

help: ## Show this list
	@grep -E '^[a-zA-Z_-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'

install: ## Install editor types, lint, format and esbuild (k6 itself needs none of this)
	npm install

smoke: ## 30 s smoke test. make smoke APP=slowshop
	$(K6) run -e ENV=$(ENV) -e PROFILE=smoke -e APP=$(APP) -e TESTID=$(TESTID) tests/smoke.test.ts

run: ## Run TEST with PROFILE. make run TEST=tests/slowshop.test.ts PROFILE=load
	$(K6) run $(K6_ENV) $(TEST)

pizza: ## QuickPizza journey. make pizza PROFILE=stress TIME_SCALE=0.1
	$(K6) run $(K6_ENV) tests/quickpizza.test.ts

shop: ## SlowShop browse + buy mix. make shop PROFILE=load
	$(K6) run $(K6_ENV) tests/slowshop.test.ts

inspect: ## Print the options k6 would run with, without running. make inspect PROFILE=spike
	$(K6) inspect $(K6_ENV) --execution-requirements $(TEST)

profiles: ## Validate all six profiles against TEST (no load is sent)
	@for p in smoke load stress spike breakpoint soak; do \
	  $(K6) inspect -e ENV=$(ENV) -e PROFILE=$$p --execution-requirements $(TEST) > /dev/null \
	    && echo "ok    $$p" || { echo "FAIL  $$p"; exit 1; }; \
	done

check: typecheck lint ## Everything CI runs before a test: types, lint, format
	npx prettier --check .

typecheck: ## TypeScript, no output files
	npx tsc --noEmit

lint: ## ESLint
	npx eslint .

format: ## Rewrite files with Prettier
	npx prettier --write .

bundle: ## Build bundling/src/*.test.ts (which import npm packages) into dist/
	node bundling/build.mjs

run-bundle: bundle ## Build, then run the bundled contract test
	$(K6) run -e ENV=$(ENV) dist/contract.test.js

hooks: ## Install the git pre-commit hook for this clone
	git config core.hooksPath "$$(git rev-parse --show-prefix).githooks"
	git config k6framework.dir "$$(git rev-parse --show-prefix | sed 's#/$$##')"
	@echo "pre-commit hook installed"

clean: ## Remove build output
	rm -rf dist
