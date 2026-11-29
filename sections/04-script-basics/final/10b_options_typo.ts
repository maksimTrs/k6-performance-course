// The same options with one letter too many, to show who catches the typo.
//   k6 run --once 10b_options_typo.ts    k6 only warns, and runs anyway
//   npx tsc --noEmit                      TypeScript stops it
import http from 'k6/http';
import { Options } from 'k6/options';

export const options: Options = {
  vus: 2,
  durration: '5s',
};

export default function (): void {
  http.get(`${__ENV.BASE_URL || 'http://localhost:3333'}/api/quotes`);
}
