import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const html=fs.readFileSync(new URL("index.html",import.meta.url),"utf8");
const js=html.slice(html.indexOf('const db=getFirestore('),html.indexOf('</script>'));
class El{
 constructor(){this.children=[];this.hidden=false;this.disabled=false;this.value="";this.textContent="";this.events={}}
 addEventListener(k,f){this.events[k]=f}
 append(...children){this.children.push(...children)}
 replaceChildren(...children){this.children=children}
 scrollIntoView(){this.scrolled=true}focus(){this.focused=true}
}
const els=new Map(); const get=id=>{if(!els.has(id))els.set(id,new El());return els.get(id)};
get("name").value="ワイ";
const data=new Map([["_meta",{next:1}]]);
let authCb,collectionName,dbName,reads=0;
const mock={
 auth:{},app:{},tenant:"synthetic",console,
 document:{getElementById:get,createDocumentFragment:()=>new El(),createElement:()=>new El()},
 getFirestore:(_a,n)=>{dbName=n;return data},
 collection:(d,n)=>{collectionName=n;return d},doc:(c,id)=>({c,id}),query:(c)=>c,orderBy:()=>{},limit:()=>{},
 getDocFromServer:async r=>{reads++;return {data:()=>r.c.get(r.id)}},
 getDocsFromServer:async c=>({docs:[...c.entries()].filter(([k])=>k!=="_meta").sort((a,b)=>b[1].number-a[1].number).slice(0,50).map(([,v])=>({data:()=>v}))}),
 runTransaction:async(_d,fn)=>{const pending=[];const n=await fn({get:async r=>({data:()=>r.c.get(r.id),exists:()=>r.c.has(r.id)}),set:(r,d)=>pending.push(()=>r.c.set(r.id,d)),update:(r,d)=>pending.push(()=>r.c.set(r.id,{...r.c.get(r.id),...d}))});pending.forEach(f=>f());return n},
 serverTimestamp:()=>"fixture",onAuthStateChanged:(_a,cb)=>authCb=cb
};
vm.createContext(mock);vm.runInContext(js,mock);assert.equal(dbName,"se-light");assert.equal(collectionName,"contactBoard");
authCb({uid:"fake",tenantId:"synthetic"});await new Promise(r=>setImmediate(r));assert.equal(get("board").hidden,false);assert.equal(get("status").textContent,"0件");
get("body").value="【申し送り】fixture";await get("composer").events.submit({preventDefault(){}});
assert.equal(data.get("1").body,"【申し送り】fixture");assert.equal(data.get("_meta").next,2);assert.equal(get("body").value,"");assert.match(get("status").textContent,/1番/);
const before=reads;await get("bottomRefresh").events.click();assert.ok(reads>before);assert.equal(get("bottomRefresh").scrolled,true);
const article=get("posts").children[0].children[0];article.children[2].events.click();assert.equal(get("body").value,">>1\n");
authCb(null);assert.equal(get("board").hidden,true);assert.equal(get("submit").disabled,true);
assert.match(html,/min-height:44px/);
console.log("contact UI: database isolation, initial, post, refresh, reply, logout, touch target PASS");