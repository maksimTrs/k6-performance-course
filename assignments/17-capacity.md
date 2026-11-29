# Section 18: A capacity plan you can defend

A hands-on task for this section: a capacity plan you can defend. Instructions, a question to answer and the solution are included.

About 45 minutes.

## Instructions

Use the capacity lab (`docker compose -p capacity -f scale/compose.yaml up -d`).

### Your task

- The SLO changes: p95 under **20 ms** (not 100). Measure the capacity of ONE instance again:
   `k6 run -e SLO_P95_MS=20 final/01_breakpoint_to_capacity.js`. Write down the last passing step.
- Measure TWO instances with the same SLO (port 18092). Compute the scaling factor.
- Production facts: peak today 3,000 requests/second, growth 50 percent, you want 35 percent headroom
   and N+1. Run `final/02_headroom_plan.py` with YOUR measured capacity and scaling factor.
- One instance costs 0.12 per hour (example price), average use is 30 percent. What is the cost per
   million requests, and what would a fix that makes each instance 1.5 times faster save per month?
- Fill in `final/06_capacity_report.md` (copy it) with your numbers. One page.

### Done when

- every number in your report comes from a command output you kept,
- the report states the SLO, the workload mix and the limits of the test,
- you can answer: "what is the first thing that breaks if traffic is twice the plan?"

Solution with the build-box numbers: `assignments/solution.md`.

## Question

Share your result: paste the key part of your script or command and the numbers or output you got, and write one or two sentences on what they mean.

## Solution

The full solution is in the course files, in `sections/17-capacity/assignments/` (brief.md, solution.md).

## Assignment 18: solution (and the filled-in report of the capacity-report lesson)

Numbers are from the build box on 2026-11-18 (see `../RUNLOG.md`). The box was shared, and the load generator ran
on the same machine as the system under test, so YOUR numbers will differ. The steps do not.
The runs in the RUNLOG used the lesson SLO (p95 under 100 ms). With the assignment's stricter SLO (p95 under 20 ms)
the same step table gives the same answer here, because response time jumps from about 1.5 ms straight to about
160 ms at the limit: one instance 3500, two instances 6000. That "cliff" shape is typical for a CPU-bound
service and is worth one sentence in the report: tightening the SLO buys nothing, there is no slow slope to cut off.

### Steps 1 to 4

```
$ k6 run -e SLO_P95_MS=20 final/01_breakpoint_to_capacity.js        # port 18091 -> last passing step: 3500
$ bash final/03_scale_out.sh                                         # 3500 and 6000 -> factor 1.71, efficiency 0.86
$ python3 final/02_headroom_plan.py --capacity 3500 --peak 3000 --growth 0.5 --headroom 0.35 --scaling 0.86
measured capacity per instance :     3500 req/s (inside the SLO)
peak today                     :     3000 req/s
planned peak (+50% growth)     :     4500 req/s
usable per instance            :     1956 req/s (35% headroom, 0.86 scaling)
instances for the peak         :        3
instances with one spare (N+1) :        4
if one of the 4 fails, the rest run at 50% of measured capacity
on a normal day (3000 req/s) each of the 4 runs at 25%
$ python3 final/05_cost_per_request.py --price 0.12 --capacity 3500 --avg-util 0.30 --instances 4 --speedup 1.5
price per instance-hour        : 0.1200
cost per million requests, instance 100% busy : 0.0095
cost per million requests, at 30% average use : 0.0317
fleet of 4: 350.40 per month for 11,038 million requests
a 1.5x capacity fix: 4 -> 3 instances, saves 87.60 per month
not included: database, cache, network, storage, load balancer, engineering time

```

### Step 5: the report

## Capacity report: SlowShop (image `slowshop:local`), 2026-11-18

### 1. The answer

One instance (1 CPU) serves **3500 requests per second** inside the SLO. For the planned peak of 4500 requests
per second we need **4 instances** (3 for the load plus one spare). At today's peak that is 25 percent utilisation.

### 2. What "inside the SLO" means

| SLO 
| Limit 
|

|---|---|

| p95 response time 
| 20 ms 
|

| failed requests 
| 1 percent 
|

| dropped iterations in the test 
| under 1 percent of a step 
|

### 3. How it was measured

- Test: staircase (`01_breakpoint_to_capacity.js`), 500 to 8000 requests per second in steps of 500, 10 s per step, 10 s warm-up.
- Workload mix: 70 percent product list (20 rows), 30 percent product page. Reads only.
- System under test: SlowShop limited to 1 CPU and 512 MB heap per instance, nginx in front, Postgres 16 with
  10,000 products, on the same 16-core machine.
- Load generator: k6 v2.4.0 on the same machine (a limit of this test, see section 8).
- Files: `results/scale_one.json`, `results/scale_two.json` and the `.log` next to them.

### 4. Results (one instance)

| Requests per second 
| p95 ms 
| failed % 
| dropped 
| inside SLO 
|

|---|---|

| 3000 
| 1.46 
| 0.00 
| 0 
| yes 
|

| 3500 
| 1.48 
| 0.00 
| 0 
| yes 
|

| 4000 
| 162.11 
| 0.00 
| 2497 
| no 
|

| 4500 
| 193.26 
| 0.00 
| 9715 
| no 
|

Capacity number: **3500**. First failure: step 4000, p95 and dropped iterations together.

### 5. Scaling

| Instances 
| Capacity (req/s) 
| Factor 
|

|---|---|

| 1 
| 3500 
| 1.00 
|

| 2 
| 6000 
| 1.71 
|

Efficiency 0.86. What is shared: Postgres used 4.2 CPU cores during the two-instance run while each shop
instance was at 89 percent of its one core (`docker stats`, in `results/scale_two.cpu`).

### 6. Plan

Peak today 3000 req/s, growth 50 percent, headroom 35 percent, one spare: the eight lines above. 4 instances.

### 7. Cost

At the example price of 0.12 per instance-hour and 30 percent average use: 0.0317 per million requests,
350.40 per month for the fleet. A fix that makes an instance 1.5 times faster saves one instance: 87.60 per month.
Database and network are not included.

### 8. Limits of this test

- Reads only. No logins, no checkouts: the capacity of the write path is a different number.
- Load generator, application and database shared one machine, and that machine was shared with other work;
  an earlier run on a busier box measured 2000 instead of 3500 for the same instance.
- Ten seconds per step is short. No soak, no failover, no autoscaling delay (the autoscaling lesson measured that separately).

### 9. What breaks first, and the next step

If traffic is twice the plan (9000 req/s) the database breaks first, not the shop instances: with two instances
Postgres was already at 4.2 cores. The next step is to test the read path with a cache or a read replica before
adding a fifth shop instance.
