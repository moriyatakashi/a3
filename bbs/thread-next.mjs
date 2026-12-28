// Thread rollover: pure decisions and an injected atomic store. No DB access on import.
export const MAX_POST=1000;
export const CREATE_AT=995;
export function threadId(n){
  if(!Number.isSafeInteger(n)||n<1||n>999)throw new Error("thread-number");
  return String(n).padStart(3,"0");
}
export function parseThread(value){
  if(value===null||value==="")return 1;
  if(!/^\d{3}$/.test(value)||value==="000")throw new Error("thread-number");
  return Number(value);
}
export function pathFor(n){
  const id=threadId(n);
  return n===1?["bbs"]:["bbsThreads",id,"posts"];
}
export function nextState(n,last,nextMeta){
  threadId(n);
  if(!Number.isSafeInteger(last)||last<5||last>MAX_POST)throw new Error("post-number");
  if(n===999)return {action:"none",reason:"limit"};
  if(last<CREATE_AT)return {action:"none",reason:"early"};
  if(nextMeta!==null&&nextMeta!==undefined){
    if(nextMeta.previousThread!==threadId(n)||!Number.isSafeInteger(nextMeta.next)||nextMeta.next<6||nextMeta.next>1001)throw new Error("next-inconsistent");
    return {action:"open",thread:threadId(n+1)};
  }
  return {action:"create",thread:threadId(n+1)};
}
// The caller must do all reads before writes in one Firestore transaction. Server rules
// must independently enforce owner identity, source threshold, exact initial fields and
// no overwrite. Name strings do not authenticate the 995 poster.
export function validInitialTemplates(rows){
  return Array.isArray(rows)&&rows.length===5&&rows.every((r,i)=>r&&r.number===i+1&&r.kind==="template"&&r.author==="テンプレ"&&typeof r.body==="string"&&r.body.trim()&&r.body.length<=4000);
}
export async function createNextThread({tx,n,templates,postData}){
  threadId(n); if(n===999)throw new Error("thread-limit");
  const nextN=n+1, source=pathFor(n), dest=pathFor(nextN);
  if(!Array.isArray(templates)||templates.length!==5||templates.some(x=>typeof x!=="string"||!x.trim()||x.length>4000))throw new Error("templates");
  const sourceMeta=await tx.read([...source,"_meta"]);
  if(!sourceMeta||!Number.isSafeInteger(sourceMeta.next))throw new Error("source-missing");
  const last=sourceMeta.next-1;
  const prior=await tx.read([...source,String(CREATE_AT)]);
  if(!prior||prior.number!==CREATE_AT||prior.kind!=="post")throw new Error("threshold-post");
  const meta=await tx.read([...dest,"_meta"]);
  const decision=nextState(n,last,meta);
  if(decision.action!=="create"&&decision.action!=="open")throw new Error("early");
  const rows=await Promise.all(templates.map((_,i)=>tx.read([...dest,String(i+1)])));
  if(decision.action==="open"){if(!validInitialTemplates(rows))throw new Error("next-inconsistent");return decision;}
  if(rows.some(x=>x!==null&&x!==undefined))throw new Error("partial");
  for(let i=0;i<5;i++)tx.create([...dest,String(i+1)],postData(i+1,"template","テンプレ",templates[i]));
  tx.create([...dest,"_meta"],{next:6,previousThread:threadId(n)});
  return {action:"created",thread:threadId(nextN)};
}
export function threadUrl(n,anchor=""){
  const id=threadId(n);
  if(anchor&&!/^#(?:p\d{1,4}|latest10|latest|all|range-\d+-\d+)$/.test(anchor))throw new Error("anchor");
  return (n===1?"./":"?thread="+id)+anchor;
}
export function callScope(n,number){
  // Existing @すま call accepts only a number, not the thread ID.
  // Never wake the wrong post from 002 onward until the relay is adapted.
  if(!Number.isInteger(number)||number<6||number>MAX_POST)throw new Error("post-number");
  return n===1?{enabled:true,number}:{enabled:false,reason:"thread-aware-relay-required"};
}
