// Small check helpers so every flow reports failures the same way.

import { check } from 'k6';
import type { Reply } from '../clients/http.ts';

/**
 * Checks the status and that a body arrived. Returns the typed body, or null when the step failed,
 * so a flow can write:  const order = expectOk(shop.checkout(), 'checkout', 201); if (!order) return;
 */
export function expectOk<T>(reply: Reply<T>, step: string, status = 200): T | null {
  const ok = check(reply, {
    [`${step}: status ${status}`]: (r) => r.res.status === status,
    [`${step}: has a JSON body`]: (r) => r.data !== null,
  });
  return ok ? reply.data : null;
}

/** For answers with no body, like 204 from a DELETE. */
export function expectStatus(reply: Reply<unknown>, step: string, status: number): boolean {
  return check(reply, { [`${step}: status ${status}`]: (r) => r.res.status === status });
}
