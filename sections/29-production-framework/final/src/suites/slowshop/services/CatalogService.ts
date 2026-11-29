// The catalog counter of the shop: list products, open one product.
// It knows SlowShop's paths and what a correct answer looks like. It does not
// know about VUs, scenarios or thresholds.
import { type HttpTransport, isObject, parseJson } from '../../../framework/http/HttpTransport.ts';
import { ContractError } from '../../../framework/errors.ts';
import { isProduct, type Product } from './models.ts';

export class CatalogService {
  constructor(private readonly client: HttpTransport, private readonly baseUrl: string) {}

  // --- keep
  // A page of one category. Status 200 is not enough: the body must be a list,
  // not empty, every item a real product, and every item from the category we asked for.
  list(category: string, page: number): Product[] {
    const res = this.client.send({
      method: 'GET', url: `${this.baseUrl}/api/products?category=${encodeURIComponent(category)}&page=${page}&size=20`,
      endpoint: 'list_products', kind: 'api', expectedStatus: 200,
    });
    const json = parseJson(res.body);
    if (res.status !== 200 || !isObject(json) || !Array.isArray(json.items) || !json.items.length ||
        !json.items.every((p) => isProduct(p) && p.category === category))
      throw new ContractError('list_products_contract');
    return json.items as Product[];
  }

  // --- keep
  // One product page: it must be the product we asked for, with a price.
  get(id: number): Product {
    const res = this.client.send({
      method: 'GET', url: `${this.baseUrl}/api/products/${id}`, endpoint: 'get_product', kind: 'api', expectedStatus: 200,
    });
    const json = parseJson(res.body);
    if (res.status !== 200 || !isProduct(json) || json.id !== id) throw new ContractError('get_product_contract');
    return json;
  }
}
