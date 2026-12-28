import {birthdayRadio} from './radio.mjs'
import {tripLink} from './radio-model.mjs'
import {explorer,el,link,$} from './ui.mjs?v=20261228'
import {day,norm,roundTrip,degrees,observations,events,nearest,histogram} from './model.mjs'
async function readFile(name) {
  try {
    const r=await fetch('./data/'+name+'.json')
    if(!r.ok)throw Error('Missing '+name)
    return await r.json()
  } catch(error) {
    $('loading').textContent='Telescope data could not load. Try reloading or use the original tables below.'
    throw error
  }
}
const [data,aliases,config,links]=await Promise.all([
 readFile('targets'),readFile('aliases'),readFile('radio'),
 fetch('./data/sky-links.json').then(r=>r.ok?r.json():{}).catch(()=>({}))
])
const labels=['All receivers','Green Bank · L','Green Bank · S','Parkes · 10 cm']
const url='https://seti.berkeley.edu/listen2019/'
const files=['','lband','sband','pks10cm']
const band=()=>$('filter').value
for(const r of data){
 r.id=r.name;r.label=aliases[r.name]||r.name
 r.key=norm(r.name+' '+r.label)
 r.x=24+(24-degrees(r.obs[0][2]))*35.5
 r.y=17+(90-degrees(r.obs[0][3]))*1.83
}
const sky=$('sky')
let pool=data
function fromPoint(event){
 const box=sky.getBoundingClientRect()
 return nearest(pool,(event.clientX-box.left)*sky.width/box.width,(event.clientY-box.top)*sky.height/box.height)
}
sky.addEventListener('pointermove',e=>{
 const a=fromPoint(e)
 if(a)sky.title=a.label+' · '+a.name
})
sky.addEventListener('click',e=>{
 const a=fromPoint(e)
 if(a)document.dispatchEvent(new CustomEvent('mapselect',{detail:a.id}))
})
document.addEventListener('selectionempty',()=>map(null))
function map(r){
 const c=$('sky').getContext('2d')
 c.clearRect(0,0,900,390)
 c.fillStyle='#25395c'
 for(let i=0;i<5;i++)c.fillRect(24,17+82.35*i,852,1)
 for(let i=0;i<9;i++)c.fillRect(24+106.5*i,17,1,330)
 c.fillStyle='#a3c4ea';c.font='21px monospace';c.textAlign='center'
 for(let i=0;i<5;i++)c.fillText(24-i*6+'h',33+208*i,378)
 for(const a of data){c.fillStyle='#758aad65';c.fillRect(a.x,a.y,2,2)}
 for(const a of pool){c.fillStyle='#a6f7fc';c.fillRect(a.x,a.y,3,3)}
 if(!r){$('skylabel').textContent='No matching sky positions. Reset to explore all targets.';return}
 c.strokeStyle='#ffda94';c.lineWidth=3;c.beginPath();c.arc(r.x,r.y,14,0,2*Math.PI);c.stroke()
 $('skylabel').textContent='◯ '+r.name+' · Right ascension 24h → 0h · North up'
}
function frequencies(section,g,log){
 const bins=histogram(g)
 const max=Math.max(...bins.map(b=>b.rows.length))
 const chart=el('div',null,'spectrum'), info=el('div',null,'readout')
 info.setAttribute('role','status')
 const reset=el('button','All groups','allgroups')
 function show(row){
  const rows=row?row.rows:g
  for(const b of chart.children)b.setAttribute('aria-pressed',String(b.bin===row))
  info.textContent=(row?row.lo+'–'+row.hi+' MHz · ':'All frequencies · ')+rows.length+' of '+g.length+' groups'
  reset.hidden=!row
  log.replaceChildren()
  for(const [i,mhz,n] of rows)log.append(el('div','#'+i+' · '+mhz.toFixed(4)+' MHz · '+n+' event'+(n===1?'':'s')))
  log.scrollTop=0
 }
 reset.onclick=()=>show(null)
 for(const [i,bin] of bins.entries()){
   const b=el('button'),fill=el('span')
   b.bin=bin
   b.title=bin.lo+' to '+bin.hi+' MHz · '+bin.rows.length+' groups'
   b.setAttribute('aria-label',b.title);b.disabled=!bin.rows.length
   fill.style.height=76*bin.rows.length/max+'px'
   b.append(el('small',bin.rows.length||''),fill)
   b.onclick=()=>show(bin)
   chart.append(b)
 }
 const axis=el('div',null,'axis')
 axis.append(el('span',bins[0].lo+' MHz'),el('span',bins.at(-1).hi+' MHz'))
 section.append(el('p','Pick a bar to see the source rows at those middle frequencies. Each group counts once.'),chart,axis,info,reset)
 show(null)
}
function render(box,r){
 map(r)
 const obs=observations(r,band()), groups=events(r,band()),pc=obs.find(o=>o[4])?.[4]
 box.append(el('div',r.name+' / '+labels[+band()],'eyebrow'),el('h2',r.label))
 const stats=el('div',null,'stats')
 for(const [a,b] of [[obs.length,'table rows'],[groups.length,'groups'],[pc?pc+' pc':'Unlisted','distance']]){
  const d=el('div');d.append(el('b',a),el('small',b)); stats.append(d)
 }
 box.append(stats,el('p',day(obs[0][1])+' UTC · First listed pointing in this selection · RA '+obs[0][2]+' / Dec '+obs[0][3]))
 if(links[r.name]){
  const nearby=el('a','See '+r.label+' on the Sky Geometry light map →')
  nearby.href='../#lightyears&hyg='+links[r.name][0]
  box.append(nearby)
 }
 if(pc){
  const d=el('div',null,'journey'),l=el('label','Send a hypothetical radio message'),input=el('input'),p=el('p')
  input.type='range';input.min=1950;input.max=2100
  const y=Number(new URLSearchParams(location.hash.slice(1)).get('year'))
  input.value=Number.isInteger(y)&&y>=1950&&y<=2100?y:2026
  const refresh=()=>{p.textContent='Sent at the start of '+input.value+' → earliest reply around '+Math.floor(+input.value+roundTrip(pc))+' · '+roundTrip(pc).toFixed(1)+' years round trip.'}
  l.append(input);input.oninput=()=>{
    const params=new URLSearchParams(location.hash.slice(1))
    params.set('year',input.value);history.replaceState(null,'','#'+params)
    $('toSky').href='#'+params
    refresh()
  };refresh()
  d.append(l,p,el('small','Assumes an immediate reply at light speed. Distance in parsecs × 3.26156 × 2. No transmission is implied.'))
  const simulate=el('a','Try this target in Birthday radio →')
  simulate.href=tripLink({age:config.age,star:r,answer:false})
  const trip=el('p')
  trip.append(simulate)
  d.append(trip)
  box.append(d)
 }
 box.append(el('h3',groups.length+' groups in the event files'),el('p',groups.length?'The study found zero surviving candidates after screening for interference. See each group’s middle frequency below.':'No matching group in these files. A telescope can observe a target without recording a group.'))
 for(let b of [...new Set(obs.map(o=>o[0]))]){
  const section=el('details'),g=r.groups[b]||[]
  section.append(el('summary',labels[b]+' · '+g.length+' groups'))
  const log=el('div',null,'log')
  if(g.length){frequencies(section,g,log);section.open=true}
  section.append(log,link('Original group CSV',url+files[b]+'2019_events.csv'))
  box.append(section)
 }
 box.append(el('h3','Pointing log · UTC'))
 const log=el('div',null,'log')
 for(const [b,mjd,ra,dec,dist,page] of obs){
  const line=el('div',day(mjd)+' · '+labels[b]+' · ')
  line.append(link('Table '+b+', p. '+page,url+'listen2019_tables.pdf#page='+page),el('small','MJD '+mjd+' · '+ra+' / '+dec+' · '+(dist?dist+' pc':'distance blank')))
  log.append(line)
 }
 box.append(log)
}
birthdayRadio(data,config,url,links)
explorer({data,defaultId:'ProxCen',filters:labels.map((s,i)=>[i||'',s]),extra:[['','All labels'],['yes','Has groups'],['no','No groups']],
 match:(r,q,b,g)=>r.key.includes(norm(q))&&observations(r,b).length&&(!g||Boolean(events(r,b).length)===(g==='yes')),
 describe:r=>{
   const n=observations(r,band()).length, m=events(r,band()).length
   return [r.label,(r.name===r.label?'':r.name+' · ')+n+(n===1?' row · ':' rows · ')+m+(m===1?' group':' groups')]
 },
 summary:rows=>{pool=rows;return rows.length.toLocaleString('en-CA')+(rows.length===1?' target label':' target labels')},render,
 columns:['target','name','selected_receiver','observation_rows','event_groups'],file:'star-listen',
 values:r=>[r.id,r.label,labels[+band()],observations(r,band()).length,events(r,band()).length]})
