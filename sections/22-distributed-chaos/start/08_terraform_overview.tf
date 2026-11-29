# Running tests as code with Terraform (overview)
# NOT applied in the course. We only read it and run:
#   terraform init && terraform validate
# "apply" would need a Grafana Cloud stack and a token. Nothing here is secret:
# the token comes from the environment (TF_VAR_k6_token), never from this file.
# Why Terraform for tests: the test, its schedule and its limits are reviewed
# in a pull request like any other infrastructure, and can be recreated.

# --- keep
# Setup that is not typed on camera.
terraform {
  required_version = ">= 1.6"
  required_providers {
    grafana    = { source = "grafana/grafana", version = ">= 4.0" }
    kubernetes = { source = "hashicorp/kubernetes", version = ">= 2.30" }
  }
}

variable "k6_token" {
  description = "Grafana Cloud k6 API token. Set with TF_VAR_k6_token."
  type        = string
  sensitive   = true
  default     = "not-set"
}

variable "stack_id" {
  description = "Grafana Cloud stack id that owns the k6 app."
  type        = number
  default     = 0
}

# ---
# Two providers. "grafana" manages tests that run in Grafana Cloud k6.
# "kubernetes" manages objects in our own cluster, for example a TestRun.
# The kind context name is the one kubectl already uses.


# ---
# Option A: the test lives in Grafana Cloud k6. A project groups tests.
# The load test resource uploads the SAME script file we run locally, so
# there is one source of truth: the file in git.


# ---
# A schedule turns "nightly load test" into code. The recurrence rule is the
# calendar standard (RFC 5545): this one means every day.


# ---
# Option B: the test runs in OUR cluster with the k6 Operator. The script is
# a ConfigMap and the TestRun is the same YAML as the first TestRun, written as a
# Terraform object. Remember: a TestRun runs once, so in real use people
# trigger it from a pipeline; Terraform is for the pieces around it.


# ---
# Outputs are what the pipeline reads after "terraform apply",
# for example the id it needs to start the cloud test.
