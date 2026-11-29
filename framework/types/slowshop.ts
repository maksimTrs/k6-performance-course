// Types for the SlowShop API, written from the course contract (SPEC.md) and checked against real answers.
// Fields the tests do not read are marked optional, so the type stays true if the app adds or drops them.

export interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
  stock: number;
  rating?: number;
  reviewCount?: number;
}

export interface Review {
  id?: number;
  userId?: number;
  rating: number;
  text: string;
  createdAt?: string;
}

export interface ProductDetail extends Product {
  description?: string;
  reviews: Review[];
}

export interface ProductPage {
  items: Product[];
  page: number;
  size: number;
  total: number;
}

export interface ProductQuery {
  /** Pages start at 1. */
  page?: number;
  size?: number;
  category?: string;
  q?: string;
}

export interface NewUser {
  email: string;
  password: string;
  name: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
}

export interface Login {
  email: string;
  password: string;
}

export interface TokenReply {
  token: string;
}

export interface CartItem {
  productId: number;
  qty: number;
  name?: string;
  price?: number;
  lineTotal?: number;
}

export interface Cart {
  items: CartItem[];
  total: number;
}

export interface Order {
  id: number;
  status: string;
  total: number;
}

/** The fault names are part of the contract. A typo is a compile error, not a silent no-op. */
export type FaultName =
  | 'n_plus_one'
  | 'missing_index'
  | 'small_pool'
  | 'thread_starve'
  | 'memory_leak'
  | 'slow_supplier'
  | 'cache_stampede'
  | 'lock_contention'
  | 'rate_limit';

export type Faults = Record<FaultName, boolean>;
