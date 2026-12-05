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
 return n;
}
if(typeof module!=='undefined'&&require.main===module){const n=checkForms(require('node:fs').readFileSync(require('node:path').join(__dirname,'..','app.js'),'utf8'));console.log(n+' institution form checks passed');}
