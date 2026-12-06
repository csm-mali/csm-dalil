import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
const html=await fs.readFile('preview-output/CSM-V92-PREVIEW.html');
const server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({headless:true});
try{
 for(const [label,viewport] of [['mobile',{width:390,height:844}],['desktop',{width:1366,height:900}]]){
  const ctx=await browser.newContext({viewport,acceptDownloads:true}),page=await ctx.newPage(),errors=[],external=[];
  page.on('pageerror',e=>{errors.push(String(e));console.error('BROWSER_EXCEPTION '+String(e.stack||e))});
  await page.route('**/*',r=>{if(r.request().url().startsWith(url))return r.continue();external.push(r.request().url());return r.abort()});
  let n=0;const check=(name,ok)=>{assert.ok(ok,label+' '+name);n++;console.log('PASS '+label+' '+name)};
  await page.goto(url);await page.waitForFunction(()=>typeof APP!=='undefined'&&typeof APP.previewRole==='function');
  const gate=page.locator('.g-go');if(await gate.isVisible()){await gate.click();await page.locator('#gate').waitFor({state:'detached'})}
  const role=async r=>{await page.evaluate(r=>APP.previewRole(r),r);await page.waitForTimeout(150)};
  const form=async(c,id)=>{await page.evaluate(([c,id])=>APP.form(c,id),[c,id]);await page.locator('#frm').waitFor({state:'visible'})};
  const close=async()=>{await page.evaluate(()=>document.getElementById('dlg').close())};
  await role('admin');
  for(const [c,id] of [['mosques','sample1'],['schools','sample3'],['centers','sample4'],['duat','sample5'],['assoc','sample6'],['media','sample7'],['offices','sample8']]){
    await form(c,id);
    check(c+' name field loaded',(await page.locator('#f_name').inputValue()).length>0);
    check(c+' form fits viewport',await page.locator('#dlg').evaluate(e=>e.getBoundingClientRect().width<=innerWidth+1));
    check(c+' grouped optional fields',await page.locator('#frm details.more h4').count()>0);
    if(c==='offices')check('office structure visible',await page.locator('#sted').isVisible());
    await close();
  }
  await form('schools','sample3');await page.locator('#f_teachers').fill('-1');
  await page.locator('#frm button[value=save]').click();
  check('negative school count rejected',await page.locator('#ferr').innerText()!=='');await close();
  await form('media','sample7');await page.locator('#f_hours').fill('169');
  await page.locator('#frm button[value=save]').click();
  check('broadcast hours above week rejected',await page.locator('#ferr').innerText()!=='');await close();
  await role('delegate');await form('schools','sample3');await page.locator('#f_teachers').fill('12');
  await page.locator('#frm button[value=save]').click();await page.locator('#dlg').waitFor({state:'hidden'});
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('csm-v92-preview-synthetic-v1')));
  check('delegate change saved pending',stored.schools.sample3.teachers===12&&stored.schools.sample3.status==='pending');
  await page.evaluate(()=>APP.form('offices','sample8'));check('delegate cannot edit offices',!await page.locator('#dlg').isVisible());
  await role('viewer');await page.evaluate(()=>APP.form('schools','sample3'));check('viewer cannot edit schools',!await page.locator('#dlg').isVisible());
  await role('admin');await page.evaluate(()=>APP.lang());await form('schools','sample3');
  check('French form labels',(await page.locator('#w_name label').innerText()).includes('Nom'));
  await page.screenshot({path:'preview-output/V92-form-'+label+'.png'});await close();
  check('no JavaScript exceptions',errors.length===0);check('no external network requests',external.length===0);
  console.log(label+': '+n+' browser checks passed');await ctx.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
