// Local emulator only; synthetic data, no real account.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,setDoc,updateDoc,getDoc,getDocs,deleteDoc,collection} from 'firebase/firestore';
const host=process.env.FIRESTORE_EMULATOR_HOST;
if(!host||!/^(127\.0\.0\.1|localhost):\d+$/.test(host))throw Error('Local emulator required');
const env=await initializeTestEnvironment({projectId:'demo-csm-v87',firestore:{rules:readFileSync(new URL('../firestore.rules',import.meta.url),'utf8')}});
let n=0;
const ok=async p=>{await assertSucceeds(p);n++};
const no=async p=>{await assertFails(p);n++};
try{
 await env.clearFirestore();
 const region='مقاطعة باماكو',commune='المديرية الأولى';
 const img='data:image/png;base64,AAAA';
 const record={name:'Synthetic',region,commune,status:'verified',code:'BKO-M-001',createdBy:'x'};
 await env.withSecurityRulesDisabled(async ctx=>{
  const fs=ctx.firestore();
  for(const [id,role] of [['a','admin'],['r','regadmin'],['d','contributor'],['v','viewer'],['p','pending']])
   await setDoc(doc(fs,'users',id),{role,region,commune,email:id+'@example.invalid'});
  await setDoc(doc(fs,'mosques','m1'),record);
  await setDoc(doc(fs,'mosques','legacy'),{name:'Legacy',region,commune,status:'pending'});
  for(const k of ['mosques__m1','cards__c1','site__sig','site__stamp'])await setDoc(doc(fs,'photos',k),{data:img});
 });
 const as=id=>env.authenticatedContext(id,{email:id+'@example.invalid',email_verified:true}).firestore();
 const a=as('a'),r=as('r'),d=as('d'),v=as('v'),p=as('p'),g=env.unauthenticatedContext().firestore();
 // photos: no public listing; signature and stamp for approved accounts only
 await no(getDocs(collection(g,'photos')));
 await no(getDocs(collection(d,'photos')));
 await ok(getDocs(collection(a,'photos')));
 await ok(getDoc(doc(g,'photos','mosques__m1')));
 await ok(getDoc(doc(g,'photos','cards__c1')));
 for(const k of ['site__sig','site__stamp']){
  await no(getDoc(doc(g,'photos',k)));
  await no(getDoc(doc(p,'photos',k)));
  await ok(getDoc(doc(v,'photos',k)));
 }
 // delegate: verified photo is locked until the record returns to review
 await no(setDoc(doc(d,'photos','mosques__m1'),{data:img}));
 await no(deleteDoc(doc(d,'photos','mosques__m1')));
 await ok(setDoc(doc(r,'photos','mosques__m1'),{data:img}));
 // identifier and author are frozen for non-admins
 await no(updateDoc(doc(d,'mosques','m1'),{status:'pending',code:'BKO-M-999'}));
 await no(updateDoc(doc(d,'mosques','m1'),{status:'pending',createdBy:'d'}));
 await no(updateDoc(doc(r,'mosques','m1'),{code:'BKO-M-999'}));
 await ok(updateDoc(doc(d,'mosques','m1'),{status:'pending',name:'Edited'}));
 await ok(setDoc(doc(d,'photos','mosques__m1'),{data:img}));
 await ok(updateDoc(doc(d,'mosques','legacy'),{createdBy:'d'}));
 await ok(updateDoc(doc(a,'mosques','m1'),{code:'BKO-M-002'}));
 // profile email cannot be spoofed
 await no(updateDoc(doc(d,'users','d'),{email:'someone@example.invalid'}));
 await ok(updateDoc(doc(d,'users','d'),{name:'Synthetic delegate'}));
 assert.ok(n>0);
 console.log(n+' V93 security rule checks passed');
}finally{await env.cleanup()}
