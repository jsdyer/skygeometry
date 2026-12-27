const yearMs = 365.25*86400000;
export const lyPerPc = 3.261563777;
export function describe([id,proper,code,pc,ra,dec,mag,con],now) {
  const ly=pc*lyPerPc;
  const left=new Date(now-ly*yearMs).getUTCFullYear();
  return {id,proper,code,name:proper||code,pc,ly,left,ra,dec,mag,con};
}
// Use the whole calendar year. Stars between these two radii have the selected
// nominal emission year at the observation instant. Distances are estimates.
export function shell(year,now) {
  const near=Math.max(0,(now-Date.UTC(year+1,0,1))/yearMs);
  const far=(now-Date.UTC(year,0,1))/yearMs;
  return {near,far,mid:(near+far)/2};
}
export function matchStars(data,year,now,filter,latitude) {
  const {mid}=shell(year,now);
  const rows=data.filter(s=>filter==='bright'?s.mag<=6:
    filter==='named'?!!s.proper:filter==='rises'?Math.abs(latitude-s.dec)<90:true);
  const exact=rows.filter(s=>s.left===year);
  const hits=exact.length?exact:rows.slice().sort((a,b)=>Math.abs(a.ly-mid)-Math.abs(b.ly-mid)).slice(0,6);
  if(exact.length)hits.sort((a,b)=>a.mag-b.mag||a.id-b.id);
  return {rows,hits,exact:exact.length};
}
export function polar(star,radius) {
  const angle=star.ra*Math.PI/12;
  return [Math.sin(angle)*star.ly*radius,-Math.cos(angle)*star.ly*radius];
}

// Elapsed time in UTC, to match describe(). Residence time at the star is zero.
export function journey(day,ly,now){
  const sent=Date.parse(day+'T00:00:00Z');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(sent)||
     new Date(sent).toISOString().slice(0,10)!==day||
     !Number.isFinite(ly)||ly<=0||!Number.isFinite(now))return null;
  const leg=ly*yearMs;
  const arrives=sent+leg,returns=sent+2*leg;
  const phase=now<sent?'waiting':now<arrives?'outbound':now<returns?'return':'home';
  return {sent,arrives,returns,phase,fraction:Math.min(1,Math.max(0,(now-sent)/(2*leg)))};
}

// Transfer only a simulated number of whole birthdays, never the departure date.
export function birthdays(sent,now){
  const utc=new Date(now).toISOString().slice(0,10);
  const start=new Date(sent).toISOString().slice(0,10);
  return +utc.slice(0,4)-Number(start.slice(0,4))-(utc.slice(5)<start.slice(5)?1:0);
}
export function radioTrip(target,sent,now,limit){
  const age=birthdays(sent,now);
  if(age<0||age>limit)return null;
  const params=new URLSearchParams({radio:age,target,view:'play'});
  return {age,href:'./starlisten/#'+params};
}
