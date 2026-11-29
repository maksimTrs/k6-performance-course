// Solution: in your framework this file is tests/ratings.test.ts.
//   k6 run solution/ratings.test.ts
//   k6 run -e PROFILE=load -e TIME_SCALE=0.05 solution/ratings.test.ts

import { buildOptions } from '../../../../framework/config/options.ts';
import { reviewRatings } from './ratings.flow.ts';

export const options = buildOptions({
  name: 'review_ratings',
  thresholds: { 'http_req_duration{name:GET /api/ratings}': ['p(95)<300'] },
});

export default function (): void {
  reviewRatings();
}
