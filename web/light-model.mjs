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
