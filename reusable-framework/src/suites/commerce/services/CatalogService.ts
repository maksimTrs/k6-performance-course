import { type HttpTransport, parseJson, isObject } from '../../../framework/core/http/HttpTransport.ts';
import { ContractError } from '../../../framework/core/errors.ts';
export class CatalogService {
  constructor(private readonly client: HttpTransport, private readonly baseUrl: string) {}
  search(term: string): void {
    const res = this.client.send({method:'GET',url:`${this.baseUrl}/api/v1/catalog?q=${encodeURIComponent(term)}`,
      endpoint:'search_catalog',kind:'api',expectedStatus:200});
    const json = parseJson(res.body);
    if (res.status !== 200 || !isObject(json) || !Array.isArray(json.items) ||
        !json.items.length || !json.items.every(x => isObject(x) && typeof x.sku === 'string'))
      throw new ContractError('catalog_contract');
  }
}
