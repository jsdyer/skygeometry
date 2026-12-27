export const day=mjd=>new Date((+mjd-40587)*86400000).toISOString().slice(0,10)
export const norm=x=>x.toLowerCase().replace(/[^a-z0-9]/g,'')
export const roundTrip=pc=>pc==null?null:pc*6.52312
export function degrees(s){
 const [a,b,c]=s.replace('-','').split(':').map(Number)
 return (s.startsWith('-')?-1:1)*(a+b/60+c/3600)
}
export function observations(r,band){return r.obs.filter(o=>!band||String(o[0])===band)}
export function events(r,band){return Object.keys(r.groups).filter(b=>!band||band===b).flatMap(b=>r.groups[b])}

export function nearest(targets,x,y){
 return targets.reduce((best,r)=>{
   const d=Math.hypot(r.x-x,r.y-y)
   return !best||d<best.distance?{row:r,distance:d}:best
 },null)?.row
}
// Bins include their lower edge. The final bin also includes the maximum.
export function histogram(groups,n=10){
 if(!groups.length)return []
 const values=groups.map(g=>g[1])
 const start=Math.floor(Math.min(...values)),stop=Math.ceil(Math.max(...values))
 const step=Math.max(1,Math.ceil((stop-start)/n))
 const bins=Array.from({length:Math.max(1,Math.ceil((stop-start)/step))},(_,i)=>({lo:start+i*step,hi:start+(i+1)*step,rows:[]}))
 for(const row of groups)bins[Math.min(bins.length-1,Math.floor((row[1]-start)/step))].rows.push(row)
 return bins
}
