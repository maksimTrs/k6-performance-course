// SlowShop's shapes, as the services see them. Only this suite knows them.
import { isObject } from '../../../framework/http/HttpTransport.ts';

export interface ShopUser { email: string }
export interface Product { id: number; name: string; price: number; category: string }
export interface Order { id: number; status: string; total: number }

export function isShopUser(v: unknown): v is ShopUser {
  return isObject(v) && typeof v.email === 'string' && v.email.includes('@');
}
export function isProduct(v: unknown): v is Product {
  return isObject(v) && typeof v.id === 'number' && typeof v.name === 'string' &&
    typeof v.price === 'number' && typeof v.category === 'string';
}
