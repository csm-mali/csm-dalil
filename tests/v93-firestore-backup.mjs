// Local emulator only; no real account or production data.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDocFromServer,getDocsFromServer,collection,runTransaction} from 'firebase/firestore';
const host=process.env.FIRESTORE_EMULATOR_HOST;
if(!host||!/^(127\.0\.0\.1|localhost):\d+$/.test(host))throw Error('Local emulator required');
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const i=app.indexOf('function sameBackupValue('),j=app.indexOf('let restoreInProgress=',i);
const {restoreInstitutionRecord}=new Function(app.slice(i,j)+'\nreturn {restoreInstitutionRecord};')();
const env=await initializeTestEnvironment({projectId:'demo-csm-v87',firestore:{rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});
let n=0;
try{
 await env.clearFirestore();
 const region='مقاطعة باماكو',commune='المديرية الأولى';
 await env.withSecurityRulesDisabled(async ctx=>{
  const fs=ctx.firestore();
  for(const [id,role] of [['a','admin'],['d','contributor']])await setDoc(doc(fs,'users',id),{role,region,commune});
 });
 const a=env.authenticatedContext('a',{email:'a@example.invalid',email_verified:true}).firestore();
 const d=env.authenticatedContext('d',{email:'d@example.invalid',email_verified:true}).firestore();
 const g=env.unauthenticatedContext().firestore();
 const original={name:'Synthetic mosque',region,commune,status:'verified',code:'BKO-M-001',createdBy:'d',verifiedBy:'a',verifiedAt:'2026-12-01T00:00:00.000Z',legacy:{x:1}};
 const restore=(fs,c,id,value)=>{const ref=doc(fs,c,id);return restoreInstitutionRecord(value,fn=>runTransaction(fs,async tx=>{const snap=await tx.get(ref);return fn(snap.exists()?snap.data():null,v=>tx.set(ref,v));}),()=>true)};
 await assertFails(setDoc(doc(a,'mosques','direct'),original));n++;
 await assertSucceeds(restore(a,'mosques','recovered',original));n++;
 assert.deepEqual((await getDocFromServer(doc(a,'mosques','recovered'))).data(),original);n++;
 await assertSucceeds(getDocFromServer(doc(g,'mosques','recovered')));n++;
 await assertSucceeds(restore(a,'mosques','recovered',{...original,name:'Updated'}));n++;
 assert.equal((await getDocFromServer(doc(a,'mosques','recovered'))).data().name,'Updated');n++;
 await assertSucceeds(restore(a,'offices','recovered',{...original,name:'Synthetic office'}));n++;
 assert.equal((await getDocFromServer(doc(a,'offices','recovered'))).data().status,'verified');n++;
 await assertFails(restore(d,'mosques','delegate-denied',{...original,createdBy:'a'}));n++;
 const s=await assertSucceeds(getDocsFromServer(collection(a,'mosques')));assert.equal(s.metadata.fromCache,false);assert.equal(s.metadata.hasPendingWrites,false);n++;
 console.log(n+' V93 emulator checks passed');
}finally{await env.cleanup()}
