// View only. No database reads or writes. The original rows/body are never modified.
export function viewRows(rows,compact=true){
 const copy=[...rows].sort((a,b)=>a.number-b.number);
 return compact?copy.slice(-10).reverse():copy.slice(-50);
}
export function firstLine(value,max=80){
 const line=String(value??'').split(/\r?\n/).map(v=>v.trim()).find(Boolean)||'（本文なし）';
 const chars=Array.from(line);
 return chars.length>max?chars.slice(0,max).join('')+'…':line;
}
const formatter=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function formatPostedAt(timestamp){
 try {
  if(!timestamp||typeof timestamp.toDate!=='function')return null;
  const date=timestamp.toDate();if(!(date instanceof Date)||!Number.isFinite(date.valueOf()))return null;
  return {iso:date.toISOString(),label:formatter.format(date)};
 }catch{return null}
}
