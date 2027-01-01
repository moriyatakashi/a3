import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {callScope} from "./thread-next.mjs";
const html=fs.readFileSync(new URL("./index.html",import.meta.url),"utf8");
const code=html.slice(html.indexOf("function callTargets("),html.indexOf('form.addEventListener("submit"'));
assert(code.includes("async function callAIs"));
const calls=[], elem={textContent:""};
let responses=new Map();
const ctx=vm.createContext({callScope,$:()=>elem,fetch:async (url,opts)=>{
 const payload=JSON.parse(opts.body);calls.push(payload);
 const r=responses.get(payload.action);if(r instanceof Error)throw r;
 return {status:r?.[0],json:async()=>r?.[1]};
}});
vm.runInContext(code,ctx);
const targets=(a,m)=>JSON.parse(JSON.stringify(ctx.callTargets(a,m)));
assert.deepEqual(targets("ワイ","まや"),[]);
assert.deepEqual(targets("まや","@まや"),[]);
assert.deepEqual(targets("まや（転載）","@まや"),[]);
assert.deepEqual(targets("すま","@すま"),[]);
assert.deepEqual(targets("ワイ","@まや @まや"),[["まや","bbs-call-maya"]]);
assert.deepEqual(targets("ワイ","＠すま @まや"),[["すま","bbs-call"],["まや","bbs-call-maya"]]);
await ctx.callAIs(8,targets("ワイ","@まや"),2);assert.equal(calls.length,0);
responses.set("bbs-call",[503,{error:"call_off"}]);
responses.set("bbs-call-maya",[200,{called:8}]);
await ctx.callAIs(8,targets("ワイ","＠すま @まや"),1);
assert.deepEqual(calls,[{action:"bbs-call",number:8},{action:"bbs-call-maya",number:8}]);
assert.match(elem.textContent,/すま：即時起動は未接続。 まや：起動依頼を送信（返答待ち）。/);
assert.match(elem.textContent,/レスは保存済み/);
assert.match(html,/saved=true;const targets=callTargets\(author,message\);if\(targets.length\)callAIs\(n,targets,thread\)/);
for(const [response,expected] of [
 [[200,{called:8}],/送信（返答待ち）/],
 [[200,{called:9}],/結果を確認できません/],
 [[409,{error:"already_called"}],/依頼済み（再送なし）/],
 [[409,{error:"daily_limit"}],/起動上限/],
 [[503,{error:"call_off"}],/即時起動は未接続/],
 [[502,{error:"call_failed"}],/自動再送なし/],
 [new Error("offline"),/結果不明（自動再送なし）/],
]){
 responses.set("bbs-call-maya",response);
 const before=calls.length;
 await ctx.callAIs(8,targets("ワイ","@まや"),1);
 assert.match(elem.textContent,expected);
 assert.match(elem.textContent,/レスは保存済み/);
 assert.doesNotMatch(elem.textContent,/起こしました|作業完了/);
 assert.equal(calls.length,before+1);
}
console.log("PASS Maya wake UI existing checks + 7 response cases (no retry)");
