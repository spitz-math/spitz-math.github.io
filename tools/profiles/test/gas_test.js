const fs=require('fs'),crypto=require('crypto'),vm=require('vm');
const src=fs.readFileSync(process.argv[2],'utf8');
let email='jane.doe@school.org', now=Date.now();
const props={}, cache={}, rows={profiles:[['h']],people:[['h']],grants:[['h']]};
const b64ws=b=>Buffer.from(b).toString('base64').replace(/\+/g,'-').replace(/\//g,'_');
const sheet=n=>({appendRow:r=>rows[n].push(r),getRange:(a,b,c,d)=>{ if(a==='A:A') return {createTextFinder:t=>({matchEntireCell:()=>({findNext:()=>{const i=rows[n].findIndex(r=>r[0]===t);return i<0?null:{getRow:()=>i+1}}})})};
  return {getValue:()=>rows[n][a-1][b-1],setValues:v=>{v[0].forEach((x,k)=>rows[n][a-1][b-1+k]=x)}}}});
const ctx={JSON,Date:class extends Date{static now(){return now}},Math,String,Number,
 Session:{getActiveUser:()=>({getEmail:()=>email}),getEffectiveUser:()=>({getEmail:()=>'kody@school.org'})},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>props[k]=v})},
 CacheService:{getScriptCache:()=>({get:k=>cache[k]||null,put:(k,v)=>cache[k]=v,remove:k=>delete cache[k]})},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 SpreadsheetApp:{openById:()=>({getSheetByName:sheet})},
 Utilities:{Charset:{UTF_8:1},getUuid:()=>crypto.randomUUID(),computeHmacSha256Signature:(v,k)=>crypto.createHmac('sha256',k).update(v).digest(),
  base64EncodeWebSafe:(v)=>b64ws(typeof v==='string'?Buffer.from(v,'utf8'):v),base64DecodeWebSafe:s=>Buffer.from(s.replace(/-/g,'+').replace(/_/g,'/'),'base64'),
  newBlob:b=>({getDataAsString:()=>Buffer.from(b).toString('utf8')})},
 HtmlService:{XFrameOptionsMode:{ALLOWALL:1},createHtmlOutput:h=>({h,setTitle(){return this},setXFrameOptionsMode(){return this}})},
 ContentService:{MimeType:{JSON:1},createTextOutput:t=>({t,setMimeType(){return this}})},Logger:{log:console.log}};
vm.createContext(ctx); vm.runInContext(src,ctx); props.SHEET_ID='x';
const hello=()=>{const h=ctx.doGet({parameter:{origin:'https://spitzmath.com',nonce:'n1'}}).h;return JSON.parse(h.match(/var m=(\{.*?\}),o=/)[1])};
const post=b=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify(b)}}).t);
let ok=0,bad=0;const t=(n,c)=>{c?ok++:bad++;console.log((c?'PASS ':'FAIL ')+n)};
let A=hello(); t('A signs in, hint Jane D.',A.ok&&A.hint==='Jane D.'&&!JSON.stringify(A).includes('@'));
let A2=hello(); t('same student -> same pid',A2.pid===A.pid);
email='sam.lee@school.org'; let B=hello(); t('B different pid',B.pid!==A.pid);
email='x@gmail.com'; t('gmail -> NOTSCHOOL',hello().reason==='NOTSCHOOL');
email=''; t('no sign-in -> NOSIGNIN',hello().reason==='NOSIGNIN');
t('bad token refused',post({op:'read',token:A.token+'x'}).reason==='BADTOKEN');
let s=post({op:'startMatch',game:'poc',token:A.token}); t('ticket',s.ok);
t('too short',post({op:'finishMatch',ticket:s.ticket,token:A.token}).reason==='TOOSHORT');
t('B cannot use A ticket',(now+=21000,post({op:'finishMatch',ticket:s.ticket,token:B.token}).reason==='BADTICKET'));
let f=post({op:'finishMatch',ticket:s.ticket,token:A.token}); t('A counted',f.counted&&f.profile.games.poc.matches===1);
let f2=post({op:'finishMatch',ticket:s.ticket,token:A.token}); t('resend ALREADY',!f2.counted&&f2.reason==='ALREADY'&&f2.profile.games.poc.matches===1);
let x1=post({op:'startMatch',game:'poc',token:A.token}).ticket,x2=post({op:'startMatch',game:'poc',token:A.token}).ticket; now+=21000;
let r1=post({op:'finishMatch',ticket:x1,token:A.token}),r2=post({op:'finishMatch',ticket:x2,token:A.token}); t('two tabs at once: one counts',r1.counted&&!r2.counted&&r2.reason==='TOOSOON');
t('B profile empty',!post({op:'read',token:B.token}).profile.games.poc);
t('A persisted 2',post({op:'read',token:A.token}).profile.games.poc.matches===2);
t('bad game',post({op:'startMatch',game:'zzz',token:A.token}).reason==='BADGAME');
now+=9*3600e3; t('token expires',post({op:'read',token:A.token}).reason==='BADTOKEN');
t('people tab has emails only there',rows.people.length===3 && !JSON.stringify(rows.profiles).includes('@'));
console.log(ok+' pass, '+bad+' fail');
