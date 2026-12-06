'use strict';
// Service worker simulation: no browser, accounts or Firebase.
async function runOfflineChecks(source,URLImpl=URL) {
 const base='https://example.test/csm-dalil/', entries=new Map(), events={};
 let online=true, claimed=0, skipped=0, n=0;
 const check=(ok,label)=>{if(!ok)throw Error(label);n++;};
 const urlOf=r=>new URLImpl(typeof r==='string'?r:r.url,base).href;
 class Req {constructor(url,opts={}){this.url=urlOf(url);this.method=opts.method||'GET';this.mode=opts.mode||'same-origin';}}
 const response=(body)=>({ok:true,body,clone(){return response(body);}});
 const network=async r=>{if(!online)throw Error('offline');return response(urlOf(r));};
 const caches={
  async keys(){return [...entries.keys()]},
  async delete(k){return entries.delete(k)},
  async open(k){if(!entries.has(k))entries.set(k,new Map());const m=entries.get(k);
   return {async addAll(rs){const values=await Promise.all(rs.map(network));rs.forEach((r,i)=>m.set(urlOf(r),values[i]));},
    async match(r,opts={}){const u=urlOf(r);return m.get(u)||(opts.ignoreSearch?[...m].find(([k])=>k.split('?')[0]===u.split('?')[0])?.[1]:undefined);},
    async put(r,v){m.set(urlOf(r),v);}};}
 };
 const self={location:{origin:'https://example.test'},registration:{scope:base},clients:{async claim(){claimed++}},async skipWaiting(){skipped++},addEventListener(k,f){events[k]=f}};
 new Function('self','caches','Request','Response','fetch','URL',source)(self,caches,Req,{error:()=>({ok:false})},network,URLImpl);
 const version=/const VERSION = "csm-v(\d+)"/.exec(source)[1],current='csm-shell-v'+version;
 const dispatch=async(k,props={})=>{let p;events[k]({...props,waitUntil:v=>p=v,respondWith:v=>p=v});return await p;};
 await caches.open('csm-v89');await caches.open('csm-shell-v'+(Number(version)-1));await caches.open('csm-shell-v'+(Number(version)+1));await caches.open('other-app');
 await dispatch('install');
 check(skipped===1,'install calls skipWaiting');check(entries.get(current).size>=10,'shell precached');
 await dispatch('activate');
 check(claimed===1,'clients claimed');check(!entries.has('csm-v89')&&!entries.has('csm-shell-v'+(Number(version)-1)),'obsolete caches removed');
 check(entries.has('other-app')&&entries.has('csm-shell-v'+(Number(version)+1)),'foreign and newer caches preserved');
 online=false;
 check((await dispatch('fetch',{request:new Req('./app.js?bust=1')})).ok,'offline cache-busted asset');
 check((await dispatch('fetch',{request:new Req('./unknown?u=1',{mode:'navigate'})})).body.endsWith('/index.html'),'offline navigation fallback');
 check(await dispatch('fetch',{request:new Req('./version.json?t=1')})===undefined,'version request bypass');
 check(await dispatch('fetch',{request:new Req('https://example.test/other/app.js')})===undefined,'scope respected');
 check(await dispatch('fetch',{request:new Req('./app.js',{method:'POST'})})===undefined,'POST bypass');
 entries.get(current).delete(urlOf('./app.js'));let reply;
 await dispatch('message',{data:'ensure-shell',ports:[{postMessage:v=>reply=v}]});
 check(reply.ready===false,'failed offline repair reports failure');
 online=true;await dispatch('message',{data:'ensure-shell',ports:[{postMessage:v=>reply=v}]});
 check(reply.ready===true&&entries.get(current).has(urlOf('./app.js')),'reconnection repairs shell');
 online=false;check((await dispatch('fetch',{request:new Req('./app.js')})).ok,'repaired shell available offline');
 return n;
}
if(typeof module!=='undefined'&&require.main===module)runOfflineChecks(require('node:fs').readFileSync(require('node:path').join(__dirname,'..','sw.js'),'utf8')).then(n=>console.log(n+' isolated offline checks passed')).catch(e=>{console.error(e);process.exitCode=1;});
