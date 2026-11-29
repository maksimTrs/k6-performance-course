import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { writeFileSync } from 'node:fs';
async function run(cmd,args,env) {
  return new Promise((resolve,reject)=>{
    const p=spawn(cmd,args,{env:{...process.env,...env},stdio:'inherit'});
    p.on('error',reject); p.on('close',(code,signal)=>resolve({code,signal}));
  });
}
async function ready(child) {
  for(let i=0;i<50;i++) {
    if(child.exitCode!==null) throw new Error('Mock failed to start; port 3000 must be free');
    try { if((await fetch('http://127.0.0.1:3000/health')).ok) return; } catch {}
    await delay(100);
  }
  throw new Error('Mock health timeout');
}
const results=[];
for(const [mode,latency,expected] of [['healthy',0,0],['healthy',650,99]]) {
  const mock=spawn(process.execPath,['tools/mock-api/server.mjs'],{env:{...process.env,MOCK_MODE:mode,DELAY_MS:String(latency),TOKEN_TTL_SECONDS:'3'},stdio:'inherit'});
  try {
    await ready(mock);
    const result=await run(process.execPath,['tools/run.mjs','load'],{RUN_ID:`verify-load-${latency}-${Date.now()}`,TARGET_ENV:'local'});
    const stats=await (await fetch('http://127.0.0.1:3000/stats')).json();
    const passed=result.code===expected && !result.signal;
    results.push({mode,latency,expectedExit:expected,...result,passed,stats});
    if(!passed) throw new Error(`Unexpected exit for ${mode}: ${result.code}`);
  } finally {
    await new Promise(resolve=>{if(mock.exitCode!==null) return resolve();mock.once('close',resolve);mock.kill('SIGTERM');});
  }
}
writeFileSync('results/load-verification.json',JSON.stringify(results,null,2));
console.log('Healthy load passed; injected latency failed as expected.');
