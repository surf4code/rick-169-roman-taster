// Headless Chrome driver without any npm package (needs node 22+).
// node run.mjs --gl swiftshader|lavapipe|llvmpipe --page index.html --q "w=960&h=540" --frames 0,30,60 | --range a,b --out dir --ext jpg|png
import {spawn} from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
const A={}; const av=process.argv.slice(2);
for(let i=0;i<av.length;i+=2)A[av[i].replace(/^--/,'')]=av[i+1];
const ROOT=path.dirname(fileURLToPath(import.meta.url));
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.bin':'application/octet-stream'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=path.join(ROOT,u==='/'?'index.html':u);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)){r.writeHead(404);return r.end();}
  r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(f).pipe(r);});
await new Promise(k=>srv.listen(0,'127.0.0.1',k));
const PORT=srv.address().port;
const chrome=A.chrome||process.env.CHROME||['/usr/bin/google-chrome','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(f=>fs.existsSync(f));
const gl=A.gl||'swiftshader';
const G={swiftshader:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  lavapipe:['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist','--disable-vulkan-surface'],
  llvmpipe:['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist']}[gl];
const prof=fs.mkdtempSync(path.join(os.tmpdir(),'chr-'));
const env={...process.env};
if(gl==='llvmpipe'){env.LIBGL_ALWAYS_SOFTWARE='1';env.GALLIUM_DRIVER='llvmpipe';}
if(gl==='lavapipe'){env.VK_ICD_FILENAMES=['/usr/share/vulkan/icd.d/lvp_icd.x86_64.json','/usr/share/vulkan/icd.d/lvp_icd.json'].find(f=>fs.existsSync(f))||'';}
const ch=spawn(chrome,['--headless=new','--no-sandbox','--disable-gpu-watchdog','--disable-dev-shm-usage','--no-first-run','--mute-audio','--hide-scrollbars','--remote-debugging-port=0','--user-data-dir='+prof,'--force-color-profile=srgb','--js-flags=--max-old-space-size=8000',...G,'about:blank'],{env,stdio:['ignore','ignore','pipe']});
const wsUrl=await new Promise((k,x)=>{let b='';const to=setTimeout(()=>x(new Error('chrome start '+b.slice(0,800))),60000);ch.stderr.on('data',d=>{b+=d;const m=b.match(/ws:\/\/\S+/);if(m){clearTimeout(to);k(m[0]);}});ch.on('exit',c=>x(new Error('chrome exit '+c+b.slice(0,800))));});
const ws=new WebSocket(wsUrl);await new Promise(k=>ws.onopen=k);
let id=0;const wait=new Map();const ev=[];
ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){const w=wait.get(d.id);wait.delete(d.id);d.error?w[1](new Error(JSON.stringify(d.error))):w[0](d.result);}else ev.forEach(f=>f(d));};
let sess;const send=(method,params={},s=sess)=>new Promise((a,b)=>{const i=++id;wait.set(i,[a,b]);ws.send(JSON.stringify({id:i,method,params,sessionId:s}));});
const {targetId}=await send('Target.createTarget',{url:'about:blank'},undefined);
sess=(await send('Target.attachToTarget',{targetId,flatten:true},undefined)).sessionId;
let bad=0;
ev.push(d=>{if(d.method==='Runtime.consoleAPICalled'){const t=d.params.args.map(a=>a.value??a.description??'').join(' ');if(d.params.type==='error')bad++;console.log('['+d.params.type+']',t.slice(0,3000));}
  if(d.method==='Runtime.exceptionThrown'){bad++;const e=d.params.exceptionDetails;console.log('[EXC]',e.text,e.exception?.description||'',e.url||'',e.lineNumber);}
  if(d.method==='Network.responseReceived'&&d.params.response.status>=400&&!d.params.response.url.endsWith('favicon.ico')){bad++;console.log('[HTTP]',d.params.response.status,d.params.response.url);}
  if(d.method==='Inspector.targetCrashed'){console.log('TARGET CRASHED');process.exit(3);}});
await send('Runtime.enable');await send('Page.enable');await send('Network.enable');await send('Inspector.enable').catch(()=>{});
const ev8=async(x)=>{const r=await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
const T0=Date.now();const el=()=>((Date.now()-T0)/1000).toFixed(1);
await send('Page.navigate',{url:`http://127.0.0.1:${PORT}/${A.page||'index.html'}?${A.q||''}`});
const lim=+(A.wait||600);
for(let i=0;;i++){const s=await ev8('window.READY||0').catch(()=>0);if(s)break;if(bad&&i>4){console.log('errors while loading');ch.kill();process.exit(2);}if((Date.now()-T0)/1000>lim){console.log('load timeout');ch.kill();process.exit(2);}await new Promise(k=>setTimeout(k,200));}
console.log('loaded',el(),'s');
let fr=[];if(A.range){const [a,b]=A.range.split(',').map(Number);for(let i=a;i<=b;i++)fr.push(i);}else fr=(A.frames||'0').split(',').map(Number);
const out=A.out||'out';fs.mkdirSync(out,{recursive:true});const ext=A.ext||'jpg';
const tm=[];
for(const f of fr){const t=Date.now();
  const s=await ev8(`window.frame(${f},'${ext}')`);
  const b=Buffer.from(s,'base64');fs.writeFileSync(path.join(out,(A.prefix||'f')+String(f).padStart(5,'0')+'.'+ext),b);
  const dt=(Date.now()-t)/1000;tm.push(dt);console.log('frame',f,dt.toFixed(2),'s',(b.length/1024|0)+'kB');}
console.log('TIME total',el(),'avg',(tm.reduce((a,b)=>a+b,0)/tm.length).toFixed(2),'min',Math.min(...tm).toFixed(2),'errors',bad);
ws.close();ch.kill();srv.close();setTimeout(()=>{try{fs.rmSync(prof,{recursive:true,force:true});}catch{}process.exit(bad?1:0);},400);
