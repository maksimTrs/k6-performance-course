// LEGACY, for reference only. xk6-disruptor was archived by Grafana Labs and
// depends on go.k6.io/k6 v1; it does NOT build against k6 v2.4
// ("xk6 build v2.4.0 --with github.com/grafana/xk6-disruptor" fails to compile).
// This file runs only with an old custom binary:
//   xk6 build v1.3.0 --with github.com/grafana/xk6-disruptor@latest --output k6-disruptor-v1
//   ./k6-disruptor-v1 run k8s/chaos/disruptor-legacy.js
// The course uses k8s/chaos/netem.sh instead (works with any k6 version).
import { ServiceDisruptor } from 'k6/x/disruptor';
import http from 'k6/http';

export const options = {
  scenarios: {
    load: { executor: 'constant-arrival-rate', rate: 20, timeUnit: '1s', duration: '30s', preAllocatedVUs: 20, maxVUs: 100, exec: 'load' },
    fault: { executor: 'shared-iterations', iterations: 1, vus: 1, startTime: '5s', exec: 'fault' },
  },
};

export function load() {
  http.get(`${__ENV.BASE_URL || 'http://localhost:30333'}/api/quotes`);
}

export function fault() {
  const disruptor = new ServiceDisruptor('quickpizza', 'default');
  // 300 ms extra latency and 10 % HTTP 500 on every pod behind the service, for 20 s
  disruptor.injectHTTPFaults({ averageDelay: '300ms', errorRate: 0.1, errorCode: 500, port: 3333 }, '20s');
}
