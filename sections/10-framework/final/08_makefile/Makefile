# README and a Makefile so anyone can run it
# Run (inside the folder 08_makefile):
#        make                     (prints the help)
#        make smoke
#        make pizza PROFILE=load TIME_SCALE=0.05
#        make profiles
# In a real project this file sits in the project root, next to the README.
# The full version is framework/Makefile, and the README it belongs to is framework/README.md.
# Careful: the lines under a target must start with a TAB, not spaces.

# --- keep
# Already in the start file. Not typed on camera.
FRAMEWORK := ../../../../framework
K6        ?= k6

# ---
# Variables with defaults. "?=" means: use this value unless the caller gave one.
# So `make pizza` runs a smoke test, and `make pizza PROFILE=load` a load test.
# The safe value is the default. Nobody starts a 4 hour soak test by accident.
ENV        ?= local
PROFILE    ?= smoke
TIME_SCALE ?= 1

# ---
# Every run gets an id made of the profile and the time. It becomes a tag on
# every metric, so "which run was that?" has an answer in Grafana a week later.
TESTID ?= $(PROFILE)-$(shell date +%Y%m%d-%H%M%S)
K6_ENV  = -e ENV=$(ENV) -e PROFILE=$(PROFILE) -e TIME_SCALE=$(TIME_SCALE) -e TESTID=$(TESTID)

# ---
# With no target, make runs the first one. We make that the help, because
# the first thing a new person types is `make`.
# .PHONY says: these names are commands, not files.
.DEFAULT_GOAL := help
.PHONY: help smoke pizza shop profiles check

# ---
# The help writes itself: it prints every target that has a "## comment".
# A help text typed by hand is out of date after the second change.
help: ## Show this list
	@grep -E '^[a-zA-Z_-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  %-10s %s\n", $$1, $$2}'

# ---
# One target per thing people really do. The long k6 command with all its
# -e flags is written ONCE, here, and CI calls the same target as you do.
# "It works on my machine" usually means "I typed a different command".
smoke: ## 30 s smoke test of QuickPizza
	$(K6) run -e ENV=$(ENV) -e PROFILE=smoke -e TESTID=$(TESTID) $(FRAMEWORK)/tests/smoke.test.ts

pizza: ## QuickPizza journey: make pizza PROFILE=load TIME_SCALE=0.05
	$(K6) run $(K6_ENV) $(FRAMEWORK)/tests/quickpizza.test.ts

shop: ## SlowShop browse + buy: make shop PROFILE=load
	$(K6) run $(K6_ENV) $(FRAMEWORK)/tests/slowshop.test.ts

# ---
# A target that sends no load: k6 inspect only reads the script and prints the
# options. It proves all six profiles still load after somebody edited the JSON.
# Cheap enough to run on every commit.
profiles: ## Validate all six load profiles without sending load
	@for p in smoke load stress spike breakpoint soak; do \
	  $(K6) inspect -e PROFILE=$$p $(FRAMEWORK)/tests/quickpizza.test.ts > /dev/null \
	    && echo "ok    $$p" || { echo "FAIL  $$p"; exit 1; }; \
	done

# ---
# The quality gate from the lint lesson as one command, for people and for CI.
check: ## Type check, lint and format check of the framework
	cd $(FRAMEWORK) && npx tsc --noEmit && npx eslint . && npx prettier --check .
