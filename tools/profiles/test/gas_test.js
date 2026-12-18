const fs=require('fs'),crypto=require('crypto'),vm=require('vm');
const src=fs.readFileSync(process.argv[2],'utf8');
let email='jane.doe@school.org', now=Date.now();
const props={}, cache={}, rows={profiles:[['h']],people:[['h']],grants:[['h']],names:[['h'],['77001','maria lopez']]};
const b64ws=b=>Buffer.from(b).toString('base64').replace(/\+/g,'-').replace(/\//g,'_');
const sheet=n=>({getLastRow:()=>rows[n].length,appendRow:r=>rows[n].push(r),getRange:(a,b,c,d)=>{ if(c&&d&&a===2&&b===1) return {getValues:()=>rows[n].slice(1,1+c).map(r=>r.slice(0,d))}; if(a==='A:A') return {createTextFinder:t=>({matchEntireCell:()=>({findNext:()=>{const i=rows[n].findIndex(r=>r[0]===t);return i<0?null:{getRow:()=>i+1}}})})};
  return {getValue:()=>(rows[n][a-1]||[])[b-1],setValue:v=>{rows[n][a-1][b-1]=v},setValues:v=>{v[0].forEach((x,k)=>rows[n][a-1][b-1+k]=x)}}}});
const ctx={JSON,Date:class extends Date{static now(){return now}},Math,String,Number,
 Session:{getActiveUser:()=>({getEmail:()=>email}),getEffectiveUser:()=>({getEmail:()=>'kody@school.org'})},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>props[k]=v})},
 CacheService:{getScriptCache:()=>({get:k=>cache[k]||null,put:(k,v)=>cache[k]=v,remove:k=>delete cache[k]})},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 SpreadsheetApp:{openById:()=>({getSheetByName:sheet})},
 Utilities:{Charset:{UTF_8:1},getUuid:()=>crypto.randomUUID(),computeHmacSha256Signature:(v,k)=>Array.from(crypto.createHmac('sha256',k).update(v).digest()).map(x=>x>127?x-256:x),
  base64EncodeWebSafe:(v)=>b64ws(typeof v==='string'?Buffer.from(v,'utf8'):v),base64DecodeWebSafe:s=>Buffer.from(s.replace(/-/g,'+').replace(/_/g,'/'),'base64'),
  newBlob:b=>({getDataAsString:()=>Buffer.from(b).toString('utf8')})},
 HtmlService:{XFrameOptionsMode:{ALLOWALL:1},createHtmlOutput:h=>({h,setTitle(){return this},setXFrameOptionsMode(){return this}})},
 ContentService:{MimeType:{JSON:1},createTextOutput:t=>({t,setMimeType(){return this}})},Logger:{log:console.log}};
vm.createContext(ctx); vm.runInContext(src,ctx); props.SHEET_ID='x';
const hello=()=>{const h=ctx.doGet({parameter:{origin:'https://spitzmath.com',nonce:'n1'}}).h;return JSON.parse(h.match(/var m=(\{.*?\}),o=/)[1])};
const post=b=>{const e=email;email=b.as;const r=ctx.api(b);email=e;return JSON.parse(JSON.stringify(r))};const AE='jane.doe@school.org',BE='sam.lee@school.org';
let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'PASS ':'FAIL ')+n)};
email='kid123@students.school.org'; {const K=hello(); t('student domain accepted by default (gate does the school check)',K.ok&&K.hint==='your school account');}
props.DOMAINS='school.org'; email='jane.doe@school.org';
let A=hello(); t('A signs in, hint Jane D.',A.ok&&A.hint==='Jane D.'&&!JSON.stringify(A).includes('@'));
const H=ctx.doGet({parameter:{origin:'https://spitzmath.com',nonce:'n1'}}).h; t('bridge html escapes and calls api',H.includes('google.script.run')&&H.includes('.api(r.req)'));
let A2=hello(); t('same student -> same pid',A2.pid===A.pid);
email='sam.lee@school.org'; let B=hello(); t('B different pid',B.pid!==A.pid);
email='x@gmail.com'; t('gmail -> NOTSCHOOL',hello().reason==='NOTSCHOOL');
email=''; t('no sign-in -> NOSIGNIN',hello().reason==='NOSIGNIN');
t('gmail call refused',post({op:'read',as:'x@gmail.com'}).reason==='NOSIGNIN');
let s=post({op:'startMatch',game:'poc',as:AE}); t('ticket',s.ok);
t('too short',post({op:'finishMatch',ticket:s.ticket,as:AE}).reason==='TOOSHORT');
t('B cannot use A ticket',(now+=21000,post({op:'finishMatch',ticket:s.ticket,as:BE}).reason==='BADTICKET'));
let f=post({op:'finishMatch',ticket:s.ticket,as:AE}); t('A counted',f.counted&&f.profile.games.poc.matches===1);
let f2=post({op:'finishMatch',ticket:s.ticket,as:AE}); t('resend ALREADY',!f2.counted&&f2.reason==='ALREADY'&&f2.profile.games.poc.matches===1);
let x1=post({op:'startMatch',game:'poc',as:AE}).ticket,x2=post({op:'startMatch',game:'poc',as:AE}).ticket; now+=21000;
let r1=post({op:'finishMatch',ticket:x1,as:AE}),r2=post({op:'finishMatch',ticket:x2,as:AE}); t('two tabs at once: one counts',r1.counted&&!r2.counted&&r2.reason==='TOOSOON');
t('B profile empty',!post({op:'read',as:BE}).profile.games.poc);
t('A persisted 2',post({op:'read',as:AE}).profile.games.poc.matches===2);
t('bad game',post({op:'startMatch',game:'zzz',as:AE}).reason==='BADGAME');
t('signed-out call refused',post({op:'read',as:''}).reason==='NOSIGNIN');
let old=post({op:'startMatch',game:'poc',as:AE}).ticket; now+=4*3600e3; t('old ticket refused',post({op:'finishMatch',ticket:old,as:AE}).reason==='OLDTICKET');
t('forged ticket refused',post({op:'finishMatch',ticket:old.replace(/.$/,'A')==old?old.replace(/.$/,'B'):old.replace(/.$/,'A'),as:AE}).reason==='BADTICKET');
t('people tab has emails only there',rows.people.length===4 && !JSON.stringify(rows.profiles).includes('@'));
props.DOMAINS='';
email='77001@misd.org'; {const M=hello(); t('roster tab name by student ID',M.ok&&M.hint==='Maria L.'&&!M.needName);}
email='88002@misd.org'; {const N=hello(); t('not on roster -> needName',N.ok&&N.needName&&N.hint==='your school account');
 t('bad name refused',post({op:'setName',name:'Bobby',as:email}).reason==='NAMEFORMAT');
 const r=post({op:'setName',name:'bobby  t',as:email}); t('typed name saved as First L.',r.ok&&r.name==='Bobby T.');
 t('second set refused',post({op:'setName',name:'Evil X',as:email}).reason==='NAMESET');
 const N2=hello(); t('typed name comes back on any device',N2.hint==='Bobby T.'&&!N2.needName);
 rows.names.push(['88002@misd.org','Robert Tran']); delete cache['names_v1']; t('roster overrides typed name',hello().hint==='Robert T.');
 t('read returns name',post({op:'read',as:email}).name==='Robert T.');}
{const key='ckkey123';props.CHECKPOINT_STUDENT_KEY=key;const em='99003@misd.org';
 const code=[...crypto.createHmac('sha256',key).update(em).digest().slice(0,6)].map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
 rows.names.push([code,'Alexis Rivera','3rd']); delete cache['names_v1']; email=em; t('Checkpoint code + full name -> Alexis R.',hello().hint==='Alexis R.');}
console.log(ok+' pass, '+bad+' fail');
{const H2=ctx.doGet({parameter:{origin:'https://spitzmath.com',nonce:'n1'}}).h;const js=H2.match(/<script>([\s\S]*)<\/script>/)[1];try{new Function(js);console.log('PASS bridge script parses')}catch(e){console.log('FAIL bridge script',e.message)}}
