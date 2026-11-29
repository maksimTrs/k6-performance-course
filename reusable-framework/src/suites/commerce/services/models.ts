import { isObject } from '../../../framework/core/http/HttpTransport.ts';
export interface User { userId: string; defaultSku: string }
export interface OrderPayload { userId: string; items: Array<{sku:string; quantity:number}>; currency: 'USD' }
export function isUser(v: unknown): v is User {
  return isObject(v) && typeof v.userId === 'string' && !!v.userId && typeof v.defaultSku === 'string' && !!v.defaultSku;
}
export function orderPayload(user: User): OrderPayload {
  return {userId:user.userId, items:[{sku:user.defaultSku,quantity:1}],currency:'USD'};
}
