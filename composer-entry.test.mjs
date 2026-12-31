import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
for(const path of ["bbs/index.html","contact/index.html"]){
 const html=readFileSync(new URL("./"+path,import.meta.url),"utf8");
 const fn=html.slice(html.indexOf("function openComposerOnEntry("),html.indexOf("onAuthStateChanged(auth,",html.indexOf("function openComposerOnEntry(")));
 test(path+" 入力直行・通常表示・認証切替",()=>{
  let queue=[],scroll=0;
  const session={uid:"fixture"},scope={location:{hash:"#composer"}};
  const run=new Function("globalThis","requestAnimationFrame","$","user","epoch","ready","busy",fn+";return openComposerOnEntry;");
  const invoke=(hash,ready=true,user=session,epoch=3,after=()=>{})=>{
   scope.location.hash=hash;queue=[];
   run(scope,f=>queue.push(f),id=>({scrollIntoView(){assert.equal(id,"composer");scroll++}}),user,epoch,ready,false)(session,3);
   after();for(const f of queue)f();
  };
  invoke("");assert.equal(scroll,0);
  invoke("#composer",false);assert.equal(scroll,0);
  invoke("#composer",true,{});assert.equal(scroll,0);
  invoke("#composer",true,session,2);assert.equal(scroll,0);
  invoke("#composer",true,session,3,()=>{scope.location.hash="#board"});assert.equal(scroll,0);
  invoke("#composer");assert.equal(scroll,1);
  assert.match(html,/class="write-entry" href="#composer"/);assert.match(html,/class="list-return" href="#board"/);
  assert.match(html,/#submit\{min-height:44px;width:100%/);
  assert.ok(html.includes("openComposerOnEntry(u,e)"),"ログイン後の接続");
 });
}
