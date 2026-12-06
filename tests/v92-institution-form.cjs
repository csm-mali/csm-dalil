'use strict';
function checkForms(app){
 const take=(a,b)=>{const i=app.indexOf(a),j=app.indexOf(b,i);if(i<0||j<=i)throw Error('Missing source section '+a);return app.slice(i,j)};
 const definitions=take('const REGIONS=','const ALLC=')+take('const BAMAKO=','const ROLES=')+take('function fieldsOf(c)','// الاسم الرئيسي')+take('const INSTITUTION_SECTIONS=','const mosqueDraftKey=');
 const {CATS,fieldsOf,institutionSections}=new Function(definitions+'\nreturn {CATS,fieldsOf,institutionSections};')();
 let n=0;const check=(ok,label)=>{if(!ok)throw Error(label);n++};
 for(const cat of Object.keys(CATS).filter(c=>c!=='mosques')){
  const fields=fieldsOf(cat);
  for(const role of ['admin','contributor','regadmin']){
   const ESS=['name','name_fr','region','commune','city','quarter','landmark','gps',CATS[cat].fields[1].k];
   const isEss=f=>f.req||(ESS.includes(f.k)&&!(f.k==='name_fr'&&role==='contributor'));
   const groups=institutionSections(fields,isEss),optional=fields.filter(f=>!isEss(f)),flat=groups.flatMap(g=>g.fields);
   check(flat.length===optional.length,cat+' count');
   check(new Set(flat.map(f=>f.k)).size===flat.length,cat+' no duplicates');
   check(optional.every(f=>flat.includes(f)),cat+' same field objects and flags');
   check(groups.every(g=>g.label.length===2&&g.label.every(Boolean)&&g.fields.length),cat+' bilingual nonempty groups');
   check(!flat.some(isEss),cat+' essentials unchanged');
   check(flat.find(f=>f.k==='phone')?.priv===1,cat+' private phone preserved');
  }
 }
 const unknown={k:'legacyField',priv:1};
 check(institutionSections([unknown],()=>false)[0].fields[0]===unknown,'fallback preserves unknown field');
 check(app.includes('c==="mosques"?mosqueSections(fs)'),'mosque flow unchanged');
 const {schoolValidation,centerValidation,associationValidation,mediaValidation,preacherNewScope,mosqueBase,mosqueReviewState}=new Function(take('function mosqueBase(','APP.form=')+'\nreturn {schoolValidation,centerValidation,associationValidation,mediaValidation,preacherNewScope,mosqueBase,mosqueReviewState};')();
 for(const [k,v,e] of [['teachers','0',null],['st_m','12',null],['st_f','',null],['st_m','-1','count'],['teachers','1.5','count'],['st_f','1e3','count'],['teachers','9007199254740992','count'],['name','x'.repeat(201),'name'],['gps','91, 0','gps']])check(schoolValidation(k,v)===e,'school validation '+k+' '+v);
 const old={id:'s1',phone:'private',code:'BKO-E-0001',arrond:'legacy',unknown:{value:1},status:'verified',verifiedBy:'admin',verifiedByName:'Admin',verifiedAt:'date'};
 const saved=mosqueBase(old);check(!('id' in saved)&&!('phone' in saved)&&saved.code===old.code&&saved.unknown===old.unknown&&saved.arrond===old.arrond,'school legacy preservation and private contact excluded');
 mosqueReviewState(saved,false);check(saved.status==='pending'&&!('verifiedBy' in saved)&&!('verifiedAt' in saved)&&!('verifiedByName' in saved)&&old.status==='verified','school delegate cannot retain approval');
 for(const marker of ['const protectedForm=c==="mosques"||c==="schools"||c==="centers"||c==="assoc"||c==="duat"||c==="media"','const o=protectedForm&&id?mosqueBase(x):{}','const mosqueInitial=protectedForm?','if(protectedForm&&!isAdmin()&&(!canWrite()||!zoneOk(o)))','if(protectedForm&&id){const latest','if(protectedForm)mosqueReviewState','if(protectedForm?(phoneChanged'])check(app.includes(marker),'school protection wiring '+marker);
 for(const [k,v,e] of [['huffaz','0',null],['huffaz','',null],['huffaz','250',null],['huffaz','-1','count'],['huffaz','1.5','count'],['huffaz','1e3','count'],['huffaz','9007199254740992','count'],['teachers','-3','count'],['st_m','0',null],['st_f','42',null],['name','x'.repeat(201),'name'],['gps','91, 0','gps']])check(centerValidation(k,v)===e,'center validation '+k+' '+v);
 const center={id:'c1',code:'BKO-C-0001',riwaya:'legacy riwaya',huffaz:0,extra:{a:1},phone:'private',status:'verified',verifiedBy:'admin'};
 const draft=mosqueBase(center);check(draft.code===center.code&&draft.riwaya===center.riwaya&&draft.huffaz===0&&draft.extra===center.extra&&!('phone' in draft),'center existing fields and code retained');
 mosqueReviewState(draft,false);check(draft.status==='pending'&&!('verifiedBy' in draft)&&center.status==='verified','center delegate approval cleared');
 check(app.includes('ctx.category==="schools"||ctx.category==="centers"||ctx.category==="assoc"||ctx.category==="duat"||ctx.category==="media")&&ctx.editing'),'center legacy selections retained');
 check(app.includes('c==="centers"?centerValidation(f.k,rawValue)'),'center validation wired');
 for(const [k,v,e] of [['members','0',null],['members','',null],['members','150',null],['members','-1','count'],['members','1.5','count'],['members','1e3','count'],['members','9007199254740992','count'],['founded','1995',null],['founded','2027','founded'],['founded','0','founded'],['founded','',null],['name','x'.repeat(201),'name'],['gps','91, 0','gps']])check(associationValidation(k,v,2026)===e,'association validation '+k+' '+v);
 const assoc={id:'a1',code:'BKO-A-0001',legal:'legacy legal',fields:['legacy activity','التعليم'],members:0,extra:{a:1},phone:'private',status:'verified',verifiedBy:'admin'};
 const draftAssoc=mosqueBase(assoc);check(draftAssoc.code===assoc.code&&draftAssoc.legal===assoc.legal&&draftAssoc.fields===assoc.fields&&draftAssoc.members===0&&draftAssoc.extra===assoc.extra&&!('phone' in draftAssoc),'association existing fields and code retained');
 mosqueReviewState(draftAssoc,false);check(draftAssoc.status==='pending'&&!('verifiedBy' in draftAssoc)&&assoc.status==='verified','association delegate approval cleared');
 check(app.includes('ctx.category==="centers"||ctx.category==="assoc"||ctx.category==="duat"||ctx.category==="media")&&ctx.editing'),'association legacy selections retained');
 check(app.includes('(ctx.category==="mosques"||ctx.category==="assoc"||ctx.category==="duat"||ctx.category==="media")&&ctx.editing&&Array.isArray(v)'),'association legacy activities retained');
 check(app.includes('c==="assoc"?associationValidation(f.k,rawValue)'),'association validation wired');
 const person={id:'d1',code:'BKO-D-0001',qual:'legacy qualification',spec:['legacy specialty'],langs:['legacy language'],region:'Bamako',commune:'C1',phone:'private',status:'verified',verifiedBy:'admin'};
 const personDraft=mosqueBase(person);
 check(personDraft.code===person.code&&personDraft.qual===person.qual&&personDraft.spec===person.spec&&personDraft.langs===person.langs&&!('phone' in personDraft),'preacher legacy data and contact privacy');
 mosqueReviewState(personDraft,false);check(personDraft.status==='pending'&&!('verifiedBy' in personDraft)&&person.status==='verified','preacher delegate approval cleared');
 const scoped=preacherNewScope({name:'A',region:'Other'},{region:'R',commune:'C'},false);
 check(scoped.region==='R'&&scoped.commune==='C','preacher assigned regional and commune scope');
 const regional=preacherNewScope({name:'B'},{region:'R'},false);
 check(regional.region==='R'&&!('commune' in regional),'preacher regional assignment');
 check(preacherNewScope({region:''},{region:'R'},true).region==='','admin optional statistical region retained');
 check(!fieldsOf('duat').some(f=>['gps','city','quarter','landmark','commune'].includes(f.k)),'no new personal location fields');
 check(app.includes('if(c==="duat"&&!id)preacherNewScope(o,me,isAdmin());'),'preacher scope applied on new record');
 check(app.indexOf('if(c==="duat"&&!id)preacherNewScope')<app.indexOf('if(protectedForm&&!isAdmin()&&(!canWrite()||!zoneOk(o)))'),'preacher scope applied before checking permission');
 check(app.includes('ctx.category==="assoc"||ctx.category==="duat"||ctx.category==="media")&&ctx.editing'),'preacher historical choices preserved');
 check(app.includes('const preacherDraftKey=uid=>"csm-duat-draft-v92-"+uid'),'preacher draft account scoped');
 check(app.includes('c==="duat"?preacherDraftKey(me.uid):"csm-draft-"+c'),'preacher uses scoped draft key');
 check(app.includes('(c==="duat"&&el.id==="f_phone")'),'preacher phone excluded from new draft');
 check(app.includes('!(c==="duat"&&k==="f_phone")'),'preacher phone excluded from draft restoration');
 check(app.includes('Les remarques peuvent être publiques après validation'),'preacher public notes warning');
 for(const [k,v,e] of [['hours','0',null],['hours','',null],['hours','168',null],['hours','169','hours'],['hours','-1','hours'],['hours','1.5','hours'],['hours','1e2','hours'],['hours','9007199254740992','hours'],['hours','abc','hours'],['name','x'.repeat(201),'name'],['gps','91, 0','gps'],['freq','88.5 FM',null],['freq','https://example.test/radio',null]])check(mediaValidation(k,v)===e,'media validation '+k+' '+v);
 const media={id:'p1',code:'BKO-P-0001',kind:'legacy type',freq:'88.5 FM',hours:0,langs:['legacy language'],programs:'old programmes',extra:{a:1},phone:'private',status:'verified',verifiedBy:'admin'};
 const mediaDraft=mosqueBase(media);check(mediaDraft.code===media.code&&mediaDraft.kind===media.kind&&mediaDraft.freq===media.freq&&mediaDraft.hours===0&&mediaDraft.langs===media.langs&&mediaDraft.programs===media.programs&&mediaDraft.extra===media.extra&&!('phone' in mediaDraft),'media historical fields and contact privacy');
 mosqueReviewState(mediaDraft,false);check(mediaDraft.status==='pending'&&!('verifiedBy' in mediaDraft)&&media.status==='verified','media delegate approval cleared');
 check(app.includes('ctx.category==="duat"||ctx.category==="media")&&ctx.editing'),'media legacy selections retained');
 check(app.includes('(ctx.category==="mosques"||ctx.category==="assoc"||ctx.category==="duat"||ctx.category==="media")&&ctx.editing&&Array.isArray(v)'),'media historical broadcast languages retained');
 check(app.includes('c==="media"?mediaValidation(f.k,rawValue)'),'media validation wired');
 return n;
}
if(typeof module!=='undefined'&&require.main===module){const n=checkForms(require('node:fs').readFileSync(require('node:path').join(__dirname,'..','app.js'),'utf8'));console.log(n+' institution form checks passed');}
