# Section 17 RUNLOG (build box, 2026-11-18)

**The box was shared** (16 vCPU; nine other agents; load average 7 to 11 during these runs), and the load
generator, both SlowShop instances, nginx and Postgres all ran on it. The heavy runs here are the heaviest of my
sections: up to 8000 requests/second for about 3 minutes per staircase. Capacity numbers from this box are
examples of the METHOD. The same one-CPU instance measured 2000 req/s at 19:25 (busy box, cold JIT) and
3500 req/s at 19:56 and 20:09: that spread is itself worth showing in the lesson.

Capacity lab: `docker compose -p a9cap -f scale/compose.yaml up -d`
```
 Container a9cap-shop2-1 Healthy
 Container a9cap-lb-1 Started
real	0m26.878s
$ for p in 18091 18092; do curl -s localhost:$p/health; done
{"status":"ok"}{"status":"ok"}
```

## 17.1 `k6 run final/01_breakpoint_to_capacity.js` (one instance, port 18091)
First calibration run (STEP=200, no warm-up yet) showed why the warm-up scenario exists: the FIRST step was the slowest.
```
      { step:00200 }...............: med=1.69ms p(95)=40.74ms max=88.18ms      <- cold JVM
      { step:00400 }...............: med=1.31ms p(95)=1.71ms  max=21.96ms
      ...
      { step:01600 }...............: med=1.21ms p(95)=2.17ms  max=13.48ms
```
Run with the lesson defaults (START=500 STEP=500 STEPS=8 HOLD=10, 10 s warm-up), 19:25 UTC, busy box:
```
      { step:00500 }...............: med=1.28ms  p(95)=1.93ms   max=6.75ms
      { step:01000 }...............: med=1.41ms  p(95)=3.14ms   max=24.19ms
      { step:01500 }...............: med=2.84ms  p(95)=24.84ms  max=134.78ms
      { step:02000 }...............: med=3.44ms  p(95)=15.66ms  max=87.14ms
      { step:02500 }...............: med=33.09ms p(95)=223.56ms max=632.14ms
      { step:03000 }...............: med=21.83ms p(95)=172.46ms max=593.41ms
      { step:03500 }...............: med=92.31ms p(95)=229.64ms max=612.31ms
      { step:04000 }...............: med=80.77ms p(95)=208.75ms max=692.55ms
    http_reqs......................: 170763 1895.547682/s
    dropped_iterations.............: 14248  158.15934/s
```
p95 and errors pass through 2000 and fail from 2500. In that run the dropped-iterations limit was still a fixed
`count<5` and failed already at 1500 (77 dropped) and 2000 (27 dropped) while k6 was still starting VUs; the
limit is now 1 percent of the step and `preAllocatedVUs` is 200. The same test inside 17.3 below (quieter box):
capacity 3500.

## 17.2 `python3 final/02_headroom_plan.py --capacity 3500 --peak 5200 --growth 0.3 --headroom 0.4 --scaling 0.86`
```
measured capacity per instance :     3500 req/s (inside the SLO)
peak today                     :     5200 req/s
planned peak (+30% growth)     :     6760 req/s
usable per instance            :     1806 req/s (40% headroom, 0.86 scaling)
instances for the peak         :        4
instances with one spare (N+1) :        5
if one of the 5 fails, the rest run at 56% of measured capacity
on a normal day (5200 req/s) each of the 5 runs at 35%
```
(Defaults, `python3 final/02_headroom_plan.py`: capacity 2000 -> 6 instances, 7 with the spare.)

## 17.3 `bash final/03_scale_out.sh` (16 steps, 500 to 8000 req/s, twice; 20:07 to 20:12 UTC)
```
one instance ...
two instances ...
capacity with one instance : 3500 requests/second
capacity with two instances: 6000 requests/second
scaling factor: 1.71  (efficiency 86%)
CPU during the two-instance run:
a9cap-lb-1 cpu=58.23%
a9cap-shop2-1 cpu=89.16%
a9cap-shop1-1 cpu=89.45%
a9cap-postgres-1 cpu=422.89%
a9cap-redis-1 cpu=0.22%
a9cap-supplier-1 cpu=0.05%
```
Per step (from `results/scale_one.log` and `results/scale_two.log`):
```
one instance                                              two instances
{ step:03000 }: med=1.09ms  p(95)=1.46ms                  { step:05500 }: med=1.2ms   p(95)=1.66ms
{ step:03500 }: med=1.09ms  p(95)=1.48ms   <- last pass   { step:06000 }: med=1.23ms  p(95)=1.91ms   <- last pass
{ step:04000 }: med=17.54ms p(95)=162.11ms                { step:06500 }: med=1.52ms  p(95)=166.37ms
{ step:04500 }: med=77.34ms p(95)=193.26ms                { step:07000 }: med=10.89ms p(95)=179.84ms
dropped_iterations{scenario:step_04000} ✗ 'count<400' count=2497     dropped_iterations{scenario:step_06500} ✗ 'count<650' count=4241
http_reqs: 459041 (2698/s), dropped 225954                http_reqs: 648160 (3809/s), dropped 36850
```
Answer to the lesson title: no. Two instances gave 1.71 times the capacity, not 2. Each shop instance was at 89 %
of its one CPU and Postgres was using 4.2 cores: the database is the shared part. Honest limits: the load
generator shared the machine, so the second instance was also competing with k6 for CPU.

An earlier run with a 12-step staircase (top step 6000) printed the same `6000` for two instances because the
top step still passed: a ceiling, not a measurement. The script now goes to 8000 and prints a WARNING when the
top step passes.

## 17.4 autoscaling under a spike (kind cluster, SlowShop pod limited to 1 CPU, HPA 1..4 pods at 60 % of the 500m request)
```
$ bash k8s/metrics-server.sh       # tail
slowshop-7548bf7dfb-pptjf    3m           389Mi
$ kubectl apply -f k8s/hpa.yaml
horizontalpodautoscaler.autoscaling/slowshop created
$ bash k8s/watch-hpa.sh 235 &  ;  k6 run --summary-export ../results/autoscale_spike.json final/04_autoscale_spike.js
    ✓ 'count<2000' count=135
    ✓ 'p(95)<2000' p(95)=46.94ms
    ✓ 'rate<0.05' rate=0.00%
    http_req_duration..............: avg=10.3ms min=952.36µs med=2.68ms max=1.12s p(90)=24.94ms p(95)=46.94ms
    http_req_failed................: 0.00%  0 out of 246864
    http_reqs......................: 246864 1073.318054/s
    dropped_iterations.............: 135    0.586955/s
t=  0s  cpu=cpu:0%/60%1 min=1 max=4 replicas=1  ready=1
t= 31s  cpu=cpu:33%/60%1 min=1 max=4 replicas=1  ready=1      <- 100 req/s
t= 61s  cpu=cpu:105%/60%1 min=1 max=4 replicas=1  ready=1     <- spike reached 1500 req/s at about t=40s
t= 71s  cpu=cpu:105%/60%1 min=1 max=4 replicas=1  ready=2
t= 76s  cpu=cpu:179%/60%1 min=1 max=4 replicas=2  ready=2
t= 92s  cpu=cpu:108%/60%1 min=1 max=4 replicas=3  ready=3
t=122s  cpu=cpu:112%/60%1 min=1 max=4 replicas=4  ready=4
t=138s  cpu=cpu:55%/60%1 min=1 max=4 replicas=4  ready=4      <- back under the target, 100 s after the spike began
t=195s  cpu=cpu:37%/60%1 min=1 max=4 replicas=4  ready=4
t=226s  cpu=cpu:15%/60%1 min=1 max=4 replicas=4  ready=3      <- scale-down (60 s window) after the load left
```
(In this run `watch-hpa.sh` printed `cpu=cpu:105%/60%1`: the `1` glued to the end was the min-replicas column.
The awk print was fixed afterwards and re-run: `t=  0s  cpu:0%/60% min=1 max=4 replicas=1  ready=1`.)
What the viewer should take away: the first extra pod was Ready about 30 s after the spike reached its top, the
fourth after about 80 s; during that time the single pod ran at 105 to 179 % of its CPU request and users got a
slow tail (max 1.12 s, 135 dropped iterations) but no errors. The spike was survivable here because one pod
could just carry 1500 req/s; raise `SPIKE_RATE` to see the gap hurt.

## 17.5 `python3 final/05_cost_per_request.py --capacity 3500`
```
price per instance-hour        : 0.1000
cost per million requests, instance 100% busy : 0.0079
cost per million requests, at 25% average use : 0.0317
fleet of 6: 438.00 per month for 13,797 million requests
a 2.0x capacity fix: 6 -> 3 instances, saves 219.00 per month
not included: database, cache, network, storage, load balancer, engineering time
```
The price (0.10 per hour) is an example input, not a quote from any provider.

## 17.6
Template only; the filled-in example is `assignments/solution.md` (numbers from the runs above).

## Lane 10 box re-run (i-0xxxxxxxxxxxxxxxx, m7i.2xlarge, 8 vCPU), 2026-11-19 ~00:45-00:55 UTC

Capacity lab project renamed to `capacity` (was a9cap). First block: `k6 run --summary-export results/capacity_one.json final/01_breakpoint_to_capacity.js` on a FRESHLY started instance: even step 500 failed (p95 1.39 s, cold JVM; the 10 s warm-up was not enough right after start-up), so the helper printed 0. The lesson now warms the instance off camera first. Second block: `bash final/03_scale_out.sh` (instances warm): one instance 3000, two 4500, factor 1.50, efficiency 75 %, Postgres 3.8 cores.
```
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
warmup     ✓ [ 100% ] 000/400 VUs  10s        500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s        500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s        1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s        1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s        2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s        2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s        3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s        3500.00 iters/s
    ✗ 'count<75' count=341
    ✓ 'count<150' count=0
    ✓ 'count<225' count=0
    ✓ 'count<300' count=0
    ✓ 'count<375' count=20
    ✓ 'count<450' count=0
    ✗ 'count<525' count=4998
    ✗ 'count<600' count=13130
    http_req_duration{step:00500}
    ✗ 'p(95)<100' p(95)=1.39s
    http_req_duration{step:01000}
    ✓ 'p(95)<100' p(95)=63.71ms
    http_req_duration{step:01500}
    ✓ 'p(95)<100' p(95)=69.04ms
    http_req_duration{step:02000}
    ✓ 'p(95)<100' p(95)=1.85ms
    http_req_duration{step:02500}
    ✓ 'p(95)<100' p(95)=4.15ms
    http_req_duration{step:03000}
    ✓ 'p(95)<100' p(95)=6.62ms
    http_req_duration{step:03500}
    ✗ 'p(95)<100' p(95)=215.45ms
    http_req_duration{step:04000}
    ✗ 'p(95)<100' p(95)=226.85ms
    http_req_failed{step:00500}
    ✓ 'rate<0.01' rate=0.01%
    http_req_failed{step:01000}
    ✓ 'rate<0.01' rate=0.00%
    http_req_failed{step:01500}
    ✓ 'rate<0.01' rate=0.00%
    http_req_failed{step:02000}
    ✓ 'rate<0.01' rate=0.00%
    http_req_failed{step:02500}
    ✓ 'rate<0.01' rate=0.00%
    http_req_failed{step:03000}
    ✓ 'rate<0.01' rate=0.00%
    http_req_failed{step:03500}
    ✓ 'rate<0.01' rate=0.00%
    http_req_failed{step:04000}
    ✓ 'rate<0.01' rate=0.00%
    ✗ status is 200
      ↳  99% — ✓ 255086 / ✗ 1
      { step:00500 }...............: med=346.26ms p(95)=1.39s    max=4.83s   
      { step:01000 }...............: med=18.66ms  p(95)=63.71ms  max=173.61ms
      { step:01500 }...............: med=5.71ms   p(95)=69.04ms  max=267.53ms
      { step:02000 }...............: med=1.24ms   p(95)=1.85ms   max=25.31ms 
      { step:02500 }...............: med=1.3ms    p(95)=4.15ms   max=189.22ms
      { step:03000 }...............: med=1.38ms   p(95)=6.62ms   max=173.33ms
      { step:03500 }...............: med=91.04ms  p(95)=215.45ms max=603.05ms
      { step:04000 }...............: med=105.25ms p(95)=226.85ms max=577.23ms
      { step:00500 }...............: 0.01%  1 out of 7160
      { step:01000 }...............: 0.00%  0 out of 15001
      { step:01500 }...............: 0.00%  0 out of 22501
      { step:02000 }...............: 0.00%  0 out of 30000
      { step:02500 }...............: 0.00%  0 out of 37482
      { step:03000 }...............: 0.00%  0 out of 45012
      { step:03500 }...............: 0.00%  0 out of 47501
      { step:04000 }...............: 0.00%  0 out of 46871
    http_reqs......................: 255087 1960.820283/s
    dropped_iterations.............: 19931  153.206981/s
warmup     ✓ [ 100% ] 000/400 VUs  10s  500.00 iters/s
step_00500 ✓ [ 100% ] 000/400 VUs  15s  500.00 iters/s
step_01000 ✓ [ 100% ] 000/200 VUs  15s  1000.00 iters/s
step_01500 ✓ [ 100% ] 000/200 VUs  15s  1500.00 iters/s
step_02000 ✓ [ 100% ] 000/200 VUs  15s  2000.00 iters/s
step_02500 ✓ [ 100% ] 000/209 VUs  15s  2500.00 iters/s
step_03000 ✓ [ 100% ] 000/200 VUs  15s  3000.00 iters/s
step_03500 ✓ [ 100% ] 000/400 VUs  15s  3500.00 iters/s
step_04000 ✓ [ 100% ] 000/400 VUs  15s  4000.00 iters/s
time="2026-11-19T00:47:00Z" level=error msg="thresholds on metrics 'dropped_iterations{scenario:step_00500}, dropped_iterations{scenario:step_03500}, 
0
======
one instance ...
two instances ...
capacity with one instance : 3000 requests/second
capacity with two instances: 4500 requests/second
scaling factor: 1.50  (efficiency 75%)
CPU during the two-instance run:
capacity-lb-1 cpu=30.81%
capacity-shop2-1 cpu=87.49%
capacity-shop1-1 cpu=69.32%
capacity-postgres-1 cpu=383.88%
capacity-redis-1 cpu=0.27%
capacity-supplier-1 cpu=0.05%
CAPDONE
```
