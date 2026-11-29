import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OAuthClientCredentials } from '../src/framework/core/auth/OAuthClientCredentials.ts';
import { AuthenticatedClient } from '../src/framework/core/http/AuthenticatedClient.ts';
import type { HttpRequest, HttpResponse } from '../src/framework/core/http/HttpTransport.ts';
const config={tokenUrl:'https://id.example/token',clientId:'client',clientSecret:'SECRET'};
const response=(status:number,body:unknown):HttpResponse=>({status,body:JSON.stringify(body),durationMs:1});
test('short-lived tokens cache, refresh with skew, and invalidate',()=>{
  let now=0,calls=0;
  const auth=new OAuthClientCredentials({send(){calls++;return response(200,{access_token:`t${calls}`,expires_in:10,token_type:'Bearer'});}},config,()=>{},()=>now,()=>0);
  assert.equal(auth.token(),'t1');now=8000;assert.equal(auth.token(),'t1');
  now=9300;assert.equal(auth.token(),'t2');auth.invalidate();assert.equal(auth.token(),'t3');
});
test('malformed OAuth response fails, suppresses immediate repeat calls, and never leaks secret',()=>{
  let calls=0,failures=0;
  const auth=new OAuthClientCredentials({send(){calls++;return response(200,{access_token:'bad'});}},config,
    failed=>{if(failed)failures++;},()=>0);
  assert.throws(()=>auth.token(),e=>e instanceof Error && !e.message.includes('SECRET'));
  assert.throws(()=>auth.token());assert.equal(calls,1);assert.equal(failures,1);
});
test('transport latency cannot make an expired token usable',()=>{
  let now=0;
  const auth=new OAuthClientCredentials({send(){now=5000;return response(200,{access_token:'t',expires_in:1,token_type:'Bearer'});}},config,()=>{},()=>now);
  assert.throws(()=>auth.token());
});
test('401 invalidates cache but does not replay a write',()=>{
  let requests=0,invalidations=0;
  const client=new AuthenticatedClient({send(req:HttpRequest){requests++;assert.equal(req.headers?.Authorization,'Bearer token');return response(401,{});}},
    {token:()=> 'token',invalidate(){invalidations++;}});
  client.send({method:'POST',url:'https://api/orders',endpoint:'create_order',kind:'api',expectedStatus:201});
  assert.equal(requests,1);assert.equal(invalidations,1);
});
