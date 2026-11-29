# Worksheet: the workload model for SlowShop

You are the performance engineer for SlowShop. The product owner wants a load test for the
evening peak before the sale next month. Nobody gave you a script. They gave you numbers.
Fill in this worksheet on paper (or in a spreadsheet) first. Only then open an editor.

The numbers below are made up for this exercise. They are the kind of numbers you get from
an access log analysis (lesson 6.7) or from an analytics tool.

## What production looks like

| Fact | Value |
|---|---|
| Sessions on a normal day | 96,000 |
| Sessions in the peak hour (20:00 to 21:00) | 14,400 |
| Sale forecast from marketing | 2.5 times a normal peak |
| Median think time between clicks | 7 s |

Session mix in the peak hour, and what each kind of session does:

| Kind | Share | Requests in the session | Average response time |
|---|---|---|---|
| browse | 70 % | product list, product page, product page, recommendations | 0.08 s |
| search | 18 % | product list with `q=`, product page, add to cart, view cart | 0.10 s |
| buy | 10 % | login, product page, add to cart, checkout (POST /api/orders), view order | 0.15 s |
| report | 2 % | top-products report | 1.20 s |

## Part 1: rates

1. How many sessions per second arrive in a normal peak hour?
2. How many sessions per second must the sale test reach?
3. What is the peak-to-average ratio of a normal day? (Average = sessions per day / 86,400 s.)
4. Split the sale rate over the four kinds of session. Give each as sessions **per minute**, as a whole number.
5. How many HTTP requests per second is that in total?

## Part 2: model and executor

6. Open or closed model? One sentence why.
7. Which executor for the 30 minute peak with a 5 minute ramp up and a 5 minute ramp down?
   Write the `stages` for the browse scenario.

## Part 3: VUs (Little's law)

8. How long does one browse session last? (requests x response time + pauses between requests x think time)
9. How many browse sessions are in the system at the same moment during the sale peak? N = X x (R + Z).
   Here X is sessions per second and (R + Z) is the whole session duration.
10. Do the same for search, buy and report. What do you set as `preAllocatedVUs` for each scenario?
    Add 30 % headroom and round up.

## Part 4: the gate

11. Write three thresholds that must hold: one for errors, one for the buy flow latency, one that proves
    the test really sent the planned load.

## Part 5: write it

12. Write `slowshop_workload.js` with four scenarios. Add two environment variables so you can try it on
    a laptop: `LOAD` (a factor on every rate, default 1) and `SPEED` (divide think time by it, default 1).
    Run it with `-e LOAD=0.1 -e SPEED=10` against your local SlowShop for 30 seconds.

The filled-in worksheet is in `worksheet_solution.md`, the script is `slowshop_workload.js`.
