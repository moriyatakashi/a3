import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

for(const path of ["bbs/index.html","contact/index.html"]){
 const html=readFileSync(new URL("./"+path,import.meta.url),"utf8"),bbs=path.startsWith("bbs");
 const report=html.match(/function report\([^\n]+\}/)[0];
 const render=html.slice(html.indexOf("function render(){"),html.indexOf(bbs?"function report(":"function ensure(",html.indexOf("function render(){")));
 const submitStart=html.indexOf(bbs?'form.addEventListener("submit"':'$("composer").addEventListener("submit"');
 const submitEnd=html.indexOf("\n});",submitStart)+4;
 const handler=html.slice(submitStart,submitEnd);
 const make=()=>{
  const els=new Map(); const $=id=>{if(!els.has(id))els.set(id,{value:"",hidden:false,disabled:false,readOnly:false,textContent:"",addEventListener(k,fn){this[k]=fn}});return els.get(id)};
  const scope={ $, status:$("status"), login:$("login"),logout:$("logout"),refresh:$("refresh"),board:$("board"),submit:$("submit"),exportBtn:$("export"),name:$("name"),body:$("body"),form:$("composer"),
   checkJump(){},scheduleLayout(){}, document:{getElementById:()=>null},history:{replaceState(){}},defaultView:()=>"latest10",read:async()=>{},ensure(){},ensureUser(){},db:{},meta:{},coll:{},doc:()=>({}),postData:()=>({}),serverTimestamp:()=>0,callScope:()=>({enabled:false}),callSuma(){},thread:"fixture"};
  let pending,starts=0;
  scope.runTransaction=()=>{starts++;return new Promise((resolve,reject)=>{pending={resolve,reject}})};
  $("name").value="ワイ";$("body").value="  fixture  ";
  const names=Object.keys(scope);
  new Function(...names,"let user={uid:'fixture'},epoch=1,busy=false,ready=true,uncertain=false,next=9,viewMode='latest10';"+report+"\n"+render+"\n"+handler+"\nrender();")(...Object.values(scope));
  return {$, get starts(){return starts}, resolve:()=>pending.resolve(9),reject:()=>pending.reject(Error("fixture"))};
 };
 test(path+" 保存中は入力を保護し、結果をボタンの近くに表示",async()=>{
  const x=make(),{ $ }=x;const p=$("composer").submit({preventDefault(){}});
  assert.equal($("submit").disabled,true);assert.equal($("name").readOnly,true);assert.equal($("body").readOnly,true);
  assert.equal($("composerStatus").textContent,"保存中…");
  await $("composer").submit({preventDefault(){}});assert.equal(x.starts,1);
  x.resolve();await p;
  assert.equal($("body").value,"");assert.equal($("name").readOnly,false);assert.equal($("body").readOnly,false);
  assert.match($("composerStatus").textContent,/9番/);assert.equal($("status").textContent,$("composerStatus").textContent);
  assert.match(html,/id="composerStatus"[^>]*aria-hidden="true"/);
  assert.match(html,/reply\.addEventListener\("click",\(\)=>\{if\(busy\|\|!ready\)return;/);
 });
 test(path+" 確認できない書込は入力を保持し、再送を止める",async()=>{
  const x=make(),{ $ }=x;const p=$("composer").submit({preventDefault(){}});
  x.reject();await p;
  assert.equal($("body").value,"  fixture  ");assert.equal($("body").readOnly,false);assert.equal($("submit").disabled,true);
  assert.match($("composerStatus").textContent,/結果を確認できません/);
  await $("composer").submit({preventDefault(){}});assert.equal(x.starts,1);
 });
 test(path+" 保存中に別の入力が入っても消さない",async()=>{
  const x=make(),{ $ }=x;const p=$("composer").submit({preventDefault(){}});
  $("body").value="別の入力";x.resolve();await p;assert.equal($("body").value,"別の入力");
 });
}
