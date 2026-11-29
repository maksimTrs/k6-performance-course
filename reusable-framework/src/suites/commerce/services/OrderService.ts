import { type HttpTransport, parseJson, isObject } from '../../../framework/core/http/HttpTransport.ts';
import { ContractError } from '../../../framework/core/errors.ts';
import type { OrderPayload } from './models.ts';
export class OrderService {
  constructor(private readonly client: HttpTransport, private readonly baseUrl: string) {}
  create(payload: OrderPayload, idempotencyKey: string): string {
    const res = this.client.send({method:'POST',url:`${this.baseUrl}/api/v1/orders`,endpoint:'create_order',
      kind:'api',expectedStatus:201,body:JSON.stringify(payload),headers:{'Idempotency-Key':idempotencyKey}});
    const json = parseJson(res.body);
    if (res.status !== 201 || !isObject(json) || typeof json.orderId !== 'string' || !json.orderId)
      throw new ContractError('create_order_contract');
    return json.orderId;
  }
  verify(orderId: string, userId: string): void {
    const res = this.client.send({method:'GET',url:`${this.baseUrl}/api/v1/orders/${encodeURIComponent(orderId)}`,
      endpoint:'get_order',kind:'api',expectedStatus:200});
    const json = parseJson(res.body);
    if (res.status !== 200 || !isObject(json) || json.orderId !== orderId || json.userId !== userId || json.status !== 'created')
      throw new ContractError('get_order_contract');
  }
}
