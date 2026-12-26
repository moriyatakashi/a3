import assert from "node:assert/strict";
class Element{constructor(){this.children=[];this.value="";this.textContent="";this.hidden=false;this.disabled=false;this.files=[]}replaceChildren(...v){this.children=v}append(...v){this.children.push(...v)}addEventListener(type,fn){this["on"+type]=fn}}
const es=new Map();const $=id=>{if(!es.has(id))es.set(id,new Element);return es.get(id)};
globalThis.document={body:{dataset:{mode:"demo"}},getElementById:$,createElement:()=>new Element};
await import("./page.mjs");
assert.equal($("tables").children.length,1);assert.equal($("workspace").hidden,false);
console.log("demo list visible");
$("table-id").value="test-01";$("title").value="資料テスト";$("contributor").value="架空AI";$("csv").value="情報,状態\n試験,確認済み";$("check").onclick();
assert.equal($("preview").hidden,false);assert.equal($("save").disabled,false);console.log("CSV preview visible");
await $("save").onclick();assert.equal($("tables").children.length,2);assert.equal($("status").textContent,"保存しました：test-01");console.log("create and list");
$("csv").value="情報,状態\n試験,保留";$("check").onclick();await $("save").onclick();assert.equal($("tables").children.length,2);assert.match($("status").textContent,/すでに存在/);console.log("duplicate rejected");
$("tables").children[1].onclick();assert.equal($("selected").hidden,false);console.log("table selection");
await $("logout").onclick();assert.equal($("workspace").hidden,true);assert.equal($("csv").value,"");assert.equal($("view").children.length,0);console.log("logout clears data");
