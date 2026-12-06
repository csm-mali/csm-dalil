'use strict';
async function checkRestore(app){
 const start=app.indexOf('function backupRestoreJobs('),end=app.indexOf('APP.restore=async inp=>',start);
 if(start<0||end<=start)throw Error('missing restore functions');
 const {backupRestoreJobs,executeRestoreJobs}=new Function(app.slice(start,end)+'\nreturn {backupRestoreJobs,executeRestoreJobs};')();
 let n=0;const check=(ok,label)=>{if(!ok)throw Error(label);n++};
 const calls=[],target=Object.fromEntries(['save','savePhone','saveCard','saveNews','savePhoto','saveConfig'].map(k=>[k,async(...args)=>{calls.push([k,...args]);}]));
 const cats=['mosques','schools','centers','duat','assoc','media','offices'],image=d=>d==='image';
 const valid={app:'csm-dalil',data:{schools:[{id:'s1',name:'School',code:'BKO-E-0001',extra:{legacy:1}}]},phones:{schools__s1:'123'},cards:[{id:'c1'}],news:[{id:'n1',title:'News'}],photos:{schools__s1:'image'},config:{site:{title:'Site'},lists:{}}};
 const jobs=backupRestoreJobs(valid,cats,target,image);
 check(jobs.length===7,'all supported operations planned');check(calls.length===0,'preflight does not write');
 const result=await executeRestoreJobs(jobs,()=>true,()=>{});
 check(result.ok===7&&result.failed===0&&result.remaining===0,'complete confirmed restore');
 check(calls.every(c=>c.at(-1)===true),'all writes request confirmation');
 check(calls[0][3].code==='BKO-E-0001'&&calls[0][3].extra.legacy===1&&!('id' in calls[0][3]),'legacy fields preserved');
 for(const b of [null,{}, {...valid,data:null},{...valid,data:[]},{...valid,data:{schools:{}}},{...valid,data:{schools:[{id:'s/1',name:'School'}]}},{...valid,data:{schools:[{id:'s1',name:'School'},{id:'s1',name:'Other'}]}},{...valid,phones:{unknown__s1:'123'}},{...valid,phones:{schools__s1:42}},{...valid,cards:{}},{...valid,photos:{mosque_admin__s1:'image'}},{...valid,photos:{schools__s1:'bad'}},{...valid,config:{site:[]}}]){
  let rejected=false;try{backupRestoreJobs(b,cats,target,image)}catch(e){rejected=true}check(rejected,'malformed backup rejected');
 }
 const partial=await executeRestoreJobs([async()=>{},async()=>{throw Error('denied')},async()=>{}],()=>true,()=>{});
 check(partial.ok===2&&partial.failed===1&&partial.remaining===0,'failed writes never counted as success');
 let permitted=true;const stopped=await executeRestoreJobs([async()=>{permitted=false},async()=>{}],()=>permitted,()=>{});
 check(stopped.ok===1&&stopped.remaining===1,'stop after losing connection or authority');
 check(app.includes('if(confirmed)return tracked;'),'strict server acknowledgement');
 check(app.includes('if(!navigator.onLine||pendingWrites)'),'restore blocked offline or during pending writes');
 check(app.includes('if(!result.failed&&!result.remaining)toast(t("bkRDone"'),'success only when complete');
 check(app.includes('if(typeof restoreInProgress!=="undefined"&&restoreInProgress){updBanner(v);return}'),'reload blocked during restore');
 return n;
}
if(typeof module!=='undefined'&&require.main===module)checkRestore(require('node:fs').readFileSync(require('node:path').join(__dirname,'..','app.js'),'utf8')).then(n=>console.log(n+' restore checks passed')).catch(e=>{console.error(e);process.exitCode=1;});
