export const LIMIT={bytes:200000,rows:500,columns:30,cell:8000};
export function parseCsv(input){
 const s=String(input).replace(/^\uFEFF/,""); if(new TextEncoder().encode(s).length>LIMIT.bytes)throw Error("CSVが大きすぎます（200KBまで）");
 const out=[];let row=[],field="",quoted=false,closed=false,atStart=true;
 function finishField(){if(field.length>LIMIT.cell)throw Error("1セルが長すぎます");row.push(field);field="";closed=false;atStart=true;if(row.length>LIMIT.columns)throw Error("30列までです")}
 function finishRow(){finishField();out.push(row);row=[];if(out.length>LIMIT.rows+1)throw Error("500行までです")}
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(quoted){if(c==='"'){if(s[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=c;continue}
  if(c==='"'){if(!atStart||closed)throw Error("引用符の位置が正しくありません");quoted=true;atStart=false;continue}
  if(c===','){finishField();continue}
  if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;finishRow();continue}
  if(closed)throw Error("引用符の後に区切りが必要です");
  field+=c;atStart=false
 }
 if(quoted)throw Error("引用符が閉じていません");
 if(!atStart||field.length||row.length||closed)finishRow();
 if(out.length<2)throw Error("列名と1行以上のデータが必要です");
 const [columns,...data]=out;if(columns.some(c=>!c.trim()))throw Error("列名を入力してください");
 if(new Set(columns.map(c=>c.trim())).size!==columns.length)throw Error("列名の重複があります");
 if(data.some(r=>r.length!==columns.length))throw Error("列数が一致しない行があります");
 return {columns,rows:data.map(cells=>({cells}))};
}
export function prepareRecord(id,title,contributor,input){
 id=id.trim();title=title.trim();contributor=contributor.trim();
 if(!/^[a-z0-9][a-z0-9-]{0,39}$/.test(id))throw Error("表IDは英小文字・数字・ハイフンで1〜40文字");
 if(!title||title.length>80)throw Error("資料名は1〜80文字");
 if(!contributor||contributor.length>40)throw Error("情報元は1〜40文字");
 const p=parseCsv(input);const record={schema:"a3-knowledge-v1",title,contributor,...p};
 if(new TextEncoder().encode(JSON.stringify(record)).length>250000)throw Error("保存データが大きすぎます");
 return {id,record}
}
export function csvText(record){const quote=s=>'"'+String(s).replace(/"/g,'""')+'"';return [record.columns,...record.rows.map(row=>row.cells)].map(row=>row.map(quote).join(",")).join("\r\n")+"\r\n"}
export function validRecord(r){
 return r&&r.schema==="a3-knowledge-v1"&&typeof r.title==="string"&&typeof r.contributor==="string"&&Array.isArray(r.columns)&&r.columns.length>0&&r.columns.length<=LIMIT.columns&&r.columns.every(x=>typeof x==="string")&&Array.isArray(r.rows)&&r.rows.length>0&&r.rows.length<=LIMIT.rows&&r.rows.every(x=>x&&Array.isArray(x.cells)&&x.cells.length===r.columns.length&&x.cells.every(c=>typeof c==="string"))
}
