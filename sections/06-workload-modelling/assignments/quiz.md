# Quiz: Section 6, workload modelling

1. **In a closed model, what decides when the next request is sent?**
   - a) The clock
   - b) The arrival rate in the options
   - c) The previous response of the same VU (correct)
   - d) The server's capacity setting

   The VU waits for the answer, thinks, then sends again. A slow server slows the test down.

2. **A server freezes for 6 seconds during a test with 10 VUs and no arrival rate. How many requests record the freeze?**
   - a) All requests of those 6 seconds
   - b) About 10, one per VU (correct)
   - c) None
   - d) 600

   Each VU is stuck in one request. The requests that real users would have sent in those 6 seconds never exist. That is coordinated omission.

3. **Which executor belongs to the open model?**
   - a) constant-vus
   - b) ramping-vus
   - c) shared-iterations
   - d) constant-arrival-rate (correct)

4. **You need 40 iterations per second and one iteration takes 0.5 s. How many VUs are busy at any moment?**
   - a) 5
   - b) 20 (correct)
   - c) 40
   - d) 80

   VUs = rate x iteration duration.

5. **What does `dropped_iterations: 456` mean?**
   - a) 456 requests returned an error
   - b) 456 iterations were cut by gracefulStop
   - c) k6 wanted to start 456 iterations and had no free VU (correct)
   - d) 456 VUs were removed

6. **5 % of 10 iterations per second is 0.5. How do you write that as an arrival rate?**
   - a) `rate: 0.5, timeUnit: '1s'`
   - b) `rate: 1, timeUnit: '1s'`
   - c) `rate: 30, timeUnit: '1m'` (correct)
   - d) It cannot be done

7. **Little's law: 20 VUs, response time 0.2 s, think time 1.8 s. What throughput do you expect?**
   - a) 2 iterations per second
   - b) 10 iterations per second (correct)
   - c) 20 iterations per second
   - d) 100 iterations per second

   X = N / (R + Z) = 20 / 2.0.

8. **Why should a sleep not be used for pacing inside an arrival-rate scenario?**
   - a) k6 forbids sleep there
   - b) The rate already sets the pace, so the sleep only keeps VUs busy and raises the VU need (correct)
   - c) It makes the requests slower
   - d) It changes the summary
