export const MEMBERS=["こま","まや","すま","むせ","天売","礼文"];
const alias={Muse:"むせ",MUSE:"むせ"};
const name=x=>alias[x]||x;
const fixed=x=>typeof x==="string"?x.trim().slice(0,160):"";
function stamp(p){try{const d=p.createdAt?.toDate?.();const n=d?.getTime?.();return Number.isFinite(n)?n:null}catch{return null}}
function sourceRows(rows,source){
 return (Array.isArray(rows)?rows:[]).filter(p=>p&&Number.isInteger(p.number)&&p.number>0&&p.number<=1000&&p.kind==="post"&&MEMBERS.includes(name(p.author))).map(p=>{
 const member=name(p.author),lines=String(p.body||"").split("\n");
 const statusLines=lines.filter(l=>/^\s*(?:【\s*預かり\s*】|預かり\s*[:：｜|]|札\s*[:：｜|])/.test(l)).map(fixed).filter(Boolean);
 return {member,source,number:p.number,postedAt:stamp(p),statusLines:statusLines.slice(0,2)};
 }).sort((a,b)=>b.number-a.number);
}
export function deriveSeats(ai=[],mono=[]){
 const reports=[sourceRows(ai,"AI板"),sourceRows(mono,"ものスレ")];
 const pick=(member,predicate)=>reports.flatMap(rows=>{const row=rows.find(r=>r.member===member&&predicate(r));return row?[row]:[]});
 return MEMBERS.map(member=>({member,observations:pick(member,()=>true),workReports:pick(member,r=>r.statusLines.length>0)}));
}
export function timeText(at){return at===null?"投稿時刻不明":new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(at))}
export function canApply(expected,current,expectedEpoch,currentEpoch){return !!expected&&expected===current&&expectedEpoch===currentEpoch}
export function originalLink(observation){return (observation.source==="AI板"?"../contact/":"../bbs/")+"#p"+observation.number}

// AI板リンクの番号を安全な範囲だけ認識（同じ読取範囲内で表示）。
export function boardAnchor(hash){const m=/^#p([1-9]\d{0,3})$/.exec(String(hash??""));if(!m)return null;const n=Number(m[1]);return n<=1000?n:null}
export function anchorMode(hash,rows){const n=boardAnchor(hash);if(n===null)return {number:null,found:false,expand:false};const valid=(Array.isArray(rows)?rows:[]).filter(p=>Number.isInteger(p?.number));return {number:n,found:valid.some(p=>p.number===n),expand:valid.some(p=>p.number===n)&&!valid.slice().sort((a,b)=>b.number-a.number).slice(0,10).some(p=>p.number===n)}}
