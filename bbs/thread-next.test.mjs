import assert from "node:assert/strict";
import {threadId,parseThread,pathFor,nextState,createNextThread,threadUrl,callScope} from "./thread-next.mjs";
let count=0;const check=(fn)=>{fn();count++};
check(()=>assert.equal(threadId(2),"002")); check(()=>assert.equal(parseThread(null),1));
check(()=>assert.throws(()=>parseThread("2")));check(()=>assert.throws(()=>parseThread("000")));
check(()=>assert.deepEqual(pathFor(1),["bbs"]));check(()=>assert.deepEqual(pathFor(2),["bbsThreads","002","posts"]));
check(()=>assert.equal(nextState(1,994).action,"none"));check(()=>assert.equal(nextState(1,995).action,"create"));
check(()=>assert.equal(nextState(1,1000,{next:6,previousThread:"001"}).action,"open"));
check(()=>assert.throws(()=>nextState(1,995,{next:6,previousThread:"009"})));
check(()=>assert.throws(()=>nextState(1,995,{next:5,previousThread:"001"})));
check(()=>assert.equal(nextState(999,1000).action,"none"));
check(()=>assert.equal(threadUrl(2,"#p6"),"?thread=002#p6"));check(()=>assert.equal(threadUrl(1,"#p995"),"./#p995"));
check(()=>assert.equal(callScope(1,995).enabled,true));check(()=>assert.equal(callScope(2,6).enabled,false));
const T=["T1","T2","T3","T4","T5"],postData=(number,kind,author,body)=>({number,kind,author,body});
function memory(last,partial=false){const data=new Map([["bbs/_meta",{next:last+1}],["bbs/995",{number:995,kind:"post"}]]);if(partial)data.set("bbsThreads/002/posts/1",{number:1});let queue=[];
 return {data,run:async()=>{
 const staged=[];let wrote=false;const tx={read:async path=>{assert(!wrote,"read after write");return data.get(path.join("/"))??null},create:(path,value)=>{wrote=true;assert(!data.has(path.join("/")));staged.push([path.join("/"),value])}};
 const r=await createNextThread({tx,n:1,templates:T,postData});for(const [k,v] of staged)data.set(k,v);return r
 }}}
let d=memory(994);await assert.rejects(()=>d.run());count++;assert.equal(d.data.size,2);count++;
d=memory(995);assert.equal((await d.run()).action,"created");count++;assert.equal(d.data.size,8);count++;assert.equal(d.data.get("bbs/_meta").next,996);count++;
assert.equal((await d.run()).action,"open");count++;assert.equal(d.data.size,8);count++;
d=memory(999,true);await assert.rejects(()=>d.run(),/partial/);count++;assert.equal(d.data.size,3);count++;
d=memory(1000);assert.equal((await d.run()).action,"created");count++;
d=memory(995);d.data.set("bbs/995",{number:995,kind:"template"});await assert.rejects(()=>d.run(),/threshold-post/);count++;assert.equal(d.data.size,2);count++;
d=memory(995);await d.run();d.data.delete("bbsThreads/002/posts/3");await assert.rejects(()=>d.run(),/next-inconsistent/);count++;assert.equal(d.data.size,7);count++;
d=memory(995);await d.run();d.data.set("bbsThreads/002/posts/4",{number:4,kind:"post",author:"ワイ",body:"wrong"});await assert.rejects(()=>d.run(),/next-inconsistent/);count++;
console.log("PASS "+count+" checks");
