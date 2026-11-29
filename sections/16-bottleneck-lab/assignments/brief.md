# Assignment 17: the mystery fault

Somebody "deployed" a change to SlowShop. You do not know which one.

```bash
bash assignments/mystery.sh plant      # switches ONE of the nine faults on, without telling you
```

## Your task

1. Run the probe, a 60 second mixed workload that touches every endpoint:
   `k6 run assignments/mixed_probe.js` (from `sections/16-bottleneck-lab`).
2. From the k6 summary alone, say which REQUEST NAME is affected and how (slow, errors, spikes, 429).
3. Follow the evidence trail from the matching lesson until you can name the fault. You may use Grafana,
   `bash evidence.sh <fault>`, psql and the actuator. You may NOT call `GET /admin/faults`.
4. Write four lines: symptom, evidence, cause, fix.
5. Check yourself: `bash assignments/mystery.sh reveal`, then `bash assignments/mystery.sh fix` and run the
   probe again to get your "after" numbers.

## Done when

- you named the fault before you revealed it,
- your four lines contain at least one number from k6 and one from the server side,
- the probe passes all thresholds after the fix.
