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
provider "grafana" {
  k6_access_token = var.k6_token
  stack_id        = var.stack_id
}

provider "kubernetes" {
  config_path    = "~/.kube/config"
  config_context = "kind-k6course"
}

# ---
# Option A: the test lives in Grafana Cloud k6. A project groups tests.
# The load test resource uploads the SAME script file we run locally, so
# there is one source of truth: the file in git.
resource "grafana_k6_project" "shop" {
  name = "slowshop-performance"
}

resource "grafana_k6_load_test" "checkout_load" {
  project_id = grafana_k6_project.shop.id
  name       = "checkout-load"
  script     = file("${path.module}/../../../k8s/scripts/qp-load.js")
}

# ---
# A schedule turns "nightly load test" into code. The recurrence rule is the
# calendar standard (RFC 5545): this one means every day.
resource "grafana_k6_schedule" "nightly" {
  load_test_id = grafana_k6_load_test.checkout_load.id
  starts       = "2027-01-01T02:00:00Z"
  recurrence_rule {
    frequency = "DAILY"
    interval  = 1
  }
}

# ---
# Option B: the test runs in OUR cluster with the k6 Operator. The script is
# a ConfigMap and the TestRun is the same YAML as the first TestRun, written as a
# Terraform object. Remember: a TestRun runs once, so in real use people
# trigger it from a pipeline; Terraform is for the pieces around it.
resource "kubernetes_config_map_v1" "script" {
  metadata {
    name = "qp-load-tf"
  }
  data = {
    "qp-load.js" = file("${path.module}/../../../k8s/scripts/qp-load.js")
  }
}

resource "kubernetes_manifest" "testrun" {
  manifest = {
    apiVersion = "k6.io/v1alpha1"
    kind       = "TestRun"
    metadata   = { name = "qp-from-terraform", namespace = "default" }
    spec = {
      parallelism = 2
      script      = { configMap = { name = kubernetes_config_map_v1.script.metadata[0].name, file = "qp-load.js" } }
      arguments   = "-e RATE=20 -e DURATION=20s --tag testid=qp-from-terraform"
      runner      = { image = "grafana/k6:2.4.0" }
    }
  }
}

# ---
# Outputs are what the pipeline reads after "terraform apply",
# for example the id it needs to start the cloud test.
output "load_test_id" {
  value = grafana_k6_load_test.checkout_load.id
}
