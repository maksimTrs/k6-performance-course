# Worksheet solution: the workload model for SlowShop

## Part 1: rates

1. 14,400 sessions / 3,600 s = **4 sessions per second**.
2. 4 x 2.5 = **10 sessions per second**.
3. Average = 96,000 / 86,400 = 1.11 sessions per second. Peak / average = 4 / 1.11 = **3.6**.
   So a test sized on the daily average would send less than a third of the real peak.
4. 10 per second = 600 per minute.

   | Kind | Share | Sessions per minute |
   |---|---|---|
   | browse | 70 % | 420 |
   | search | 18 % | 108 |
   | buy | 10 % | 60 |
   | report | 2 % | 12 |

5. Requests per second = sessions per second x requests per session.
   browse 7 x 4 = 28, search 1.8 x 4 = 7.2, buy 1.0 x 5 = 5, report 0.2 x 1 = 0.2. Total **40.4 requests per second**.

## Part 2: model and executor

6. **Open model.** Shoppers arrive because of the sale, not because the previous shopper finished.
   If the shop gets slow, new shoppers still arrive.
7. `ramping-arrival-rate`, `timeUnit: '1m'`, for browse:

   ```js
   startRate: 0,
   stages: [
     { duration: '5m', target: 420 },
     { duration: '30m', target: 420 },
     { duration: '5m', target: 0 },
   ]
   ```

## Part 3: VUs (Little's law)

8. browse: 4 requests x 0.08 s = 0.32 s of response time, and 3 pauses x 7 s = 21 s of think time.
   One session lasts about **21.3 s**.
9. N = 7 sessions per second x 21.3 s = **149 browse sessions at the same time**.
10. | Kind | Session duration | X (sessions/s) | N = X x duration | preAllocatedVUs (+30 %) |
    |---|---|---|---|---|
    | browse | 4 x 0.08 + 3 x 7 = 21.3 s | 7.0 | 149 | 195 |
    | search | 4 x 0.10 + 3 x 7 = 21.4 s | 1.8 | 39 | 51 |
    | buy | 5 x 0.15 + 4 x 7 = 28.8 s | 1.0 | 29 | 38 |
    | report | 1 x 1.2 = 1.2 s | 0.2 | 0.24 | 2 |

    About 286 VUs in total. Notice what drives the number: think time, not response time.
    If the shop slows down by one second per request, browse needs 7 x 4 = 28 more VUs.
    That is why `maxVUs` sits above `preAllocatedVUs`, and why `dropped_iterations` is a threshold.

## Part 4: the gate

```js
thresholds: {
  http_req_failed: ['rate<0.01'],
  'http_req_duration{scenario:buy}': ['p(95)<500'],
  dropped_iterations: ['count==0'],
}
```

The third rule is the one people forget. Without it a test that could not keep its rate still turns green.

## Part 5

See `slowshop_workload.js`. The run that was recorded for this course is in `../RUNLOG.md`.
