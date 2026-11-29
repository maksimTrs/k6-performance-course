# Assignment 22: a distributed test that survives a fault

You have the kind cluster `k6course` with the k6 Operator, QuickPizza and SlowShop in it.

## Your task

1. Write a TestRun named `shop-chaos` that runs `k8s/scripts/slowshop-browse.js` against SlowShop
   **inside the cluster** with 3 runners, 90 requests per second in total, for 90 seconds, and sends its
   metrics to the host stack with `--out opentelemetry` and the tag `testid=shop-chaos`.
2. Start it. While it runs (from second 30 to second 60) add 150 ms of network delay to the SlowShop pods
   with `k8s/chaos/netem.sh`, then remove it.
3. Collect ONE result for the whole test with `k8s/collect-results.sh` and answer:
   - How many requests did each runner send? Why is it not 90 x 90 each?
   - Did the p95 for the whole run stay under the script's 200 ms threshold? Did every runner agree?
   - What did the fault add to a request, and why not exactly 150 ms on every request?
4. Prove that the fault is gone (`netem.sh show`).

## Done when

- `kubectl get testrun shop-chaos` says `finished`,
- you have the per-runner and the merged numbers,
- `tc qdisc show` on the pods has no `netem` line.

Solution: `assignments/solution.yaml` and `assignments/solution.sh`.
