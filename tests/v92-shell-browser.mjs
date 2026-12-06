import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
// Real browser, actual worker logic, synthetic public shell only. Never serves Firebase config.
const worker=await fs.readFile('sw.js','utf8');
assert.ok(worker.includes('const VERSION = "csm-v92"'));
const prior=worker.replace('const VERSION = "csm-v92"','const VERSION = "csm-v91"');
let version=91;
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 res.setHeader('Cache-Control','no-store');
 if(p.endsWith('/sw.js')){res.setHeader('Content-Type','text/javascript');res.end(version===91?prior:worker);return}
 if(p.endsWith('/version.json')){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({v:String(version)}));return}
 if(p.endsWith('/app.js')){res.setHeader('Content-Type','text/javascript');res.end('globalThis.shellVersion='+version);return}
 if(p.endsWith('/')||p.endsWith('/index.html')){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Isolated shell '+version+'</title><script src="app.js"></script>');return}
 res.end('synthetic asset');
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/csm-dalil/';
const browser=await chromium.launch({headless:true});
try{
 const ctx=await browser.newContext({serviceWorkers:'allow'}),page=await ctx.newPage();let n=0;
 const check=(name,ok)=>{assert.ok(ok,name);n++;console.log('PASS '+name)};
 await page.goto(url);
 await page.evaluate(async()=>{await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});await navigator.serviceWorker.ready;});
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.evaluate(async()=>{localStorage.setItem('synthetic-record','retained');await caches.open('other-app');});
 check('V91 shell installed',(await page.evaluate(()=>caches.keys())).includes('csm-shell-v91'));
 await ctx.setOffline(true);await page.reload();check('V91 offline load',await page.evaluate(()=>shellVersion)===91);
 await ctx.setOffline(false);version=92;
 await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});
 await page.waitForFunction(async()=>{const ks=await caches.keys();return ks.includes('csm-shell-v92')&&!ks.includes('csm-shell-v91')});
 await page.reload();check('V92 shell online load',await page.evaluate(()=>shellVersion)===92);
 check('unrelated cache retained',(await page.evaluate(()=>caches.keys())).includes('other-app'));
 check('local record retained',await page.evaluate(()=>localStorage.getItem('synthetic-record'))==='retained');
 await ctx.setOffline(true);await page.reload();check('V92 shell offline load',await page.evaluate(()=>shellVersion)===92);
 await page.goto(url+'index.html?u=1#schools');check('offline cache-busted navigation',await page.evaluate(()=>shellVersion)===92);
 check('route hash retained',new URL(page.url()).hash==='#schools');
 await ctx.setOffline(false);check('version endpoint network only',await page.evaluate(async()=> (await (await fetch('version.json?t=1')).json()).v)==='92');
 console.log(n+' real service worker migration checks passed');await ctx.close();
}finally{await browser.close();await new Promise(r=>server.close(r))}
