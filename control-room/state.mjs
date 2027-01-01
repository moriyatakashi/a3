export const MEMBERS=["こま","まや","すま","むせ","天売","礼文"];
const alias={Muse:"むせ",MUSE:"むせ"};
const name=x=>alias[x]||x;
const fixed=x=>typeof x==="string"?x.trim().slice(0,160):"";
function stamp(p){try{const d=p.createdAt?.toDate?.();const n=d?.getTime?.();return Number.isFinite(n)?n:null}catch{return null}}
function sourceRows(rows,source){
 return (Array.isArray(rows)?rows:[]).filter(p=>p&&Number.isInteger(p.number)&&p.number>0&&p.number<=1000&&p.kind==="post"&&MEMBERS.includes(name(p.author))).map(p=>{
 const member=name(p.author),lines=String(p.body||"").split("\n");
 const statusLines=lines.filter(l=>/^\s*(預かり\s*[:：]|札\s*[:：])/.test(l)).map(fixed).filter(Boolean);
 return {member,source,number:p.number,postedAt:stamp(p),statusLines:statusLines.slice(0,2)};
 }).sort((a,b)=>b.number-a.number);
}
export function deriveSeats(ai=[],mono=[]){
 const reports=[sourceRows(ai,"AI板"),sourceRows(mono,"ものスレ")];
 return MEMBERS.map(member=>({member,observations:reports.flatMap(rows=>{
 const latest=rows.find(r=>r.member===member);
 return latest?[latest]:[];
 })}));
}
export function timeText(at){return at===null?"投稿時刻不明":new Intl.DateTimeFormat("ja-JP",{timeZone:"Asia/Tokyo",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(at))}
export function canApply(expected,current,expectedEpoch,currentEpoch){return !!expected&&expected===current&&expectedEpoch===currentEpoch}
export function originalLink(observation){return (observation.source==="AI板"?"../contact/":"../bbs/")+"#p"+observation.number}
