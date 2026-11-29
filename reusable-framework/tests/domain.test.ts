import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OrderService } from '../src/suites/commerce/services/OrderService.ts';
import { CatalogService } from '../src/suites/commerce/services/CatalogService.ts';
import { CheckoutFlow } from '../src/suites/commerce/flows/CheckoutFlow.ts';
import type { HttpRequest } from '../src/framework/core/http/HttpTransport.ts';
test('checkout preserves business identity and idempotency across create/read',()=>{
  const seen:HttpRequest[]=[];
  const service=new OrderService({send(req){seen.push(req);return {status:req.method==='POST'?201:200,
    body:JSON.stringify({orderId:'order/1',userId:'user-1',status:'created'}),durationMs:1};}},'https://api');
  new CheckoutFlow(service).run({userId:'user-1',defaultSku:'sku-001'},'unique-key');
  assert.equal(seen[0]?.headers?.['Idempotency-Key'],'unique-key');
  assert.equal(seen[1]?.url,'https://api/api/v1/orders/order%2F1');
});
test('HTTP success with wrong owner fails semantic validation',()=>{
  const service=new OrderService({send(){return {status:200,body:'{"orderId":"a","userId":"other","status":"created"}',durationMs:1};}},'https://api');
  assert.throws(()=>service.verify('a','expected'),/get_order_contract/);
});
test('HTTP success with malformed JSON fails the catalog contract',()=>{
  const catalog=new CatalogService({send(){return {status:200,body:'not-json',durationMs:1};}},'https://api');
  assert.throws(()=>catalog.search('term'),/catalog_contract/);
});
