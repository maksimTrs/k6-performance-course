# Section 18: Capacity and scaling

Target for 18.1 to 18.3: the capacity lab, an own copy of SlowShop where each instance is limited to ONE CPU
(`scale/compose.yaml`, project `capacity`): `http://localhost:18091` = one instance behind nginx,
`http://localhost:18092` = two instances behind the same nginx. It has its own database and never touches the
main SlowShop on 8081. Target for 18.4: SlowShop in the kind cluster from Section 22 (`http://localhost:30081`).
Run commands from `sections/17-capacity` unless shown otherwise. Numbers: `RUNLOG.md` (shared box).

```bash
docker compose -p capacity -f scale/compose.yaml up -d        # about 30 s; needs the images slowshop:local + slowshop-supplier:local
```

| ref | title | class | file | run command | what the viewer sees |
|---|---|---|---|---|---|
| 18.1 | From breakpoint to capacity number | code (heavy run, about 1.5 min) | `final/01_breakpoint_to_capacity.js` | `ulimit -n 65535; k6 run final/01_breakpoint_to_capacity.js` | a staircase of 8 steps (500 to 4000 req/s, 10 s warm-up without thresholds); one pass/fail pair per step in the THRESHOLDS block; the capacity number = the last step where p95, error rate and dropped iterations all pass; `python3 capacity_from_summary.py results/x.json` reads it from a summary export |
| 18.2 | Headroom and peak planning | code | `final/02_headroom_plan.py` | `python3 final/02_headroom_plan.py --capacity <18.1 number> --peak 5200 --growth 0.3 --headroom 0.4 --scaling <18.3 efficiency>` | eight lines of reasoning: planned peak, usable capacity per instance, instances for the peak, N+1, load if one instance fails, utilisation on a normal day |
| 18.3 | Scaling out: does double the instances give double the throughput | code (heavy run, about 5 min) | `final/03_scale_out.sh` | `bash final/03_scale_out.sh` | the same staircase against one and two instances, two capacity numbers, the scaling factor and efficiency, and the CPU of every container during the two-instance run (who is the shared limit) |
| 18.4 | Autoscaling under a spike test | code (heavy run, about 4 min) | `final/04_autoscale_spike.js` | from the repo root: `bash k8s/metrics-server.sh`; `kubectl apply -f k8s/hpa.yaml`; terminal 1 `bash k8s/watch-hpa.sh`; terminal 2 `k6 run sections/17-capacity/final/04_autoscale_spike.js` | 100 -> 1500 req/s in 10 s; the watch shows CPU 105 % of request before the first new pod is Ready (about 40 s after the spike starts) and 4 pods after about 90 s; k6: dropped iterations and the slow tail during the gap, then recovery; scale-down one minute after the load is gone |
| 18.5 | Cost per request | code | `final/05_cost_per_request.py` | `python3 final/05_cost_per_request.py --capacity <18.1 number>` | cost per million requests at 100 % and at the real average utilisation, the monthly fleet cost, what a 2x capacity fix saves; prices are example inputs, said so on screen |
| 18.6 | The capacity report | theory (template walk-through) | `final/06_capacity_report.md` | open the template next to `assignments/solution.md` (the template filled with the build-box numbers) | nine short sections: the answer first, the SLO, how it was measured, the step table, scaling, plan, cost, limits, what breaks first |

Assignment: `assignments/brief.md` (a stricter SLO, your own plan and report), solution `assignments/solution.md`.

Clean up: `docker compose -p capacity -f scale/compose.yaml down -v`; `kubectl delete hpa slowshop`.
