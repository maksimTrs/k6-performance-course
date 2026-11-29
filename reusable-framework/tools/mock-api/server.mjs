import http from 'node:http';
import { randomUUID } from 'node:crypto';
const mode = process.env.MOCK_MODE ?? 'healthy';
const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';
const delayMs = Number(process.env.DELAY_MS ?? 0);
const ttlSeconds = Number(process.env.TOKEN_TTL_SECONDS ?? 60);
const tokens = new Map();
const orders = new Map();
const keys = new Map();
const counts = {token:0,create:0,read:0,search:0};
const send=(res,status,body)=>{ res.writeHead(status,{'content-type':'application/json'}); res.end(JSON.stringify(body)); };
async function body(req) {
  let text='';
  for await(const chunk of req) { text+=chunk; if(text.length>65536) throw new Error('body too large'); }
  return text;
}
const server=http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/health') return send(res,200,{ok:true});
    if(url.pathname==='/stats') return send(res,200,counts);
    if(url.pathname==='/oauth/token') {
      counts.token++;
      const form=new URLSearchParams(await body(req));
      if(mode==='auth-failure'||form.get('client_id')!=='demo-client'||form.get('client_secret')!=='demo-secret')
        return send(res,401,{error:'invalid_client'});
      const token=randomUUID(); tokens.set(token,Date.now()+ttlSeconds*1000);
      return send(res,200,{access_token:token,token_type:'Bearer',expires_in:ttlSeconds});
    }
    const token=req.headers.authorization?.replace(/^Bearer /,'');
    if(!token||!tokens.has(token)||tokens.get(token)<=Date.now()) return send(res,401,{error:'unauthorized'});
    if(delayMs) await new Promise(r=>setTimeout(r,delayMs));
    if(mode==='http-failure') return send(res,503,{error:'dependency_unavailable'});
    if(url.pathname==='/api/v1/catalog' && req.method==='GET') {
      counts.search++;
      if(mode==='malformed') return send(res,200,{items:'wrong type'});
      return send(res,200,{items:[{sku:'sku-001',name:'Demo laptop'}]});
    }
    if(url.pathname==='/api/v1/orders' && req.method==='POST') {
      counts.create++;
      const payload=JSON.parse(await body(req));
      const key=req.headers['idempotency-key'];
      if(!key||typeof payload.userId!=='string'||!payload.items?.length) return send(res,400,{error:'invalid_order'});
      if(mode==='malformed') return send(res,201,{unexpected:'missing order id'});
      const serialized=JSON.stringify(payload);
      if(keys.has(key)) {
        const old=keys.get(key);
        if(old.payload!==serialized) return send(res,409,{error:'idempotency_conflict'});
        return send(res,201,{orderId:old.id});
      }
      const id=randomUUID();
      orders.set(id,{orderId:id,userId:payload.userId,status:'created',createdAt:Date.now()});
      keys.set(key,{id,payload:serialized,createdAt:Date.now()});
      return send(res,201,{orderId:id});
    }
    if(url.pathname.startsWith('/api/v1/orders/') && req.method==='GET') {
      counts.read++;
      const order=orders.get(decodeURIComponent(url.pathname.split('/').at(-1)));
      return send(res,order?200:404,order??{error:'not_found'});
    }
    send(res,404,{error:'not_found'});
  } catch { if(!res.headersSent) send(res,400,{error:'bad_request'}); else res.end(); }
});
const cleanup=setInterval(()=>{
  const now=Date.now();
  for(const [key,value] of tokens) if(value<=now) tokens.delete(key);
  for(const [key,value] of orders) if(now-value.createdAt>300000) orders.delete(key);
  for(const [key,value] of keys) if(now-value.createdAt>300000) keys.delete(key);
},30000); cleanup.unref();
server.listen(port,host,()=>console.log(`Mock API http://${host}:${port}; mode=${mode}; delay=${delayMs}ms`));
for(const signal of ['SIGTERM','SIGINT']) process.on(signal,()=>{clearInterval(cleanup);server.close(()=>process.exit(0));});
