import {config} from './config.mjs';
import {equatorialToHorizontal, angularSeparation} from './model.mjs';
import {planFragment} from './plan.mjs';
import {localFormatter} from './local-time.mjs';
import {stars as namedStars} from './stars.mjs';
import {evening, night, track, windows, matches, nearby} from './variable-model.mjs';

const $ = key=>document.getElementById('v-'+key);
const field = key=>$(key).value;
const panel = document.getElementById('variable-stars');
const count = n=>n.toLocaleString('en-CA');
const node = (tag, value, cls)=>{
  const n=document.createElement(tag);
  if (value!==undefined) n.textContent=value;
  if (cls) n.className=cls;
  return n;
};
const text = (id,s)=>$(id).textContent=s;
const coords = s=>({ra:s.ra/15,dec:s.dec,epoch:'J2000'});
const degree = v=>v.toFixed(1)+'°';
const mag = star=>star.faintBand==='V' && star.faint!==null ? star.faint : 99;
const duration = n=> n>=60? Math.floor(n/60)+'h '+n%60+'m' : n+'m';
const position = (h)=>{
  if(h.altitude<0) return degree(-h.altitude)+' below horizon';
  if(!h.azimuthDefined) return 'Directly overhead';
  const dir=['N','NE','E','SE','S','SW','W','NW'][Math.round(h.azimuth/45)%8];
  return degree(h.altitude)+' up · '+dir+' '+Math.round(h.azimuth)%360+'°';
};

let place, frames, catalogue, tracks, matching, selection=[], ready=false;
let limit, darkness, cursor, clock, stamp, loading=false;
const colours=['#ffbf7e','#9edcff'];

function renderSite(resetDay=false) {
  const custom=field('place')==='custom';
  $('custom').hidden=!custom;
  try {
    if(custom) {
      if (!$('custom').checkValidity()) throw Error('Enter your latitude and longitude, then use the location.');
      place={latitude:+field('lat'),longitude:+field('lon'),timeZone:field('zone').trim()};
      if (!place.timeZone) throw Error('Enter a time zone such as America/Halifax.');
    } else {
      place=config.locations[+field('place')];
      $('zone').value=place.timeZone;
      $('lat').value=place.latitude;
      $('lon').value=place.longitude;
    }
    if(resetDay) $('day').value=evening(new Date(),place.timeZone);
    if(!field('day') || !$('day').validity.valid) throw Error('Choose an evening between 1900 and 2100.');
    clock=localFormatter('en-CA',{timeZone:place.timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    stamp=localFormatter('en-CA',{timeZone:place.timeZone,month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'shortOffset'});
    frames=night(place,field('day'));
    tracks=catalogue.map(star=>track(star,frames));
    $('consent').hidden=!custom;
    $('error').hidden=true;
    $('results').hidden=false;
    recalculate();
  } catch(error) {
    text('error',error instanceof RangeError?'Check the time zone. Try UTC or America/Vancouver.':error.message);
    $('error').hidden=false; $('results').hidden=true;
  }
}

function recalculate() {
  limit=+field('limit'); darkness=+field('sun');
  let total=0;
  for (const t of tracks) {
    Object.assign(t,windows(t.heights,frames,limit,darkness));
    if(t.best!==-1) total++;
  }
  const site=place.name || [degree(place.latitude),degree(place.longitude)].join(', ');
  text('overview',site+' · '+place.timeZone+' · '+count(total)+' of '+count(tracks.length)+' entries reach '+limit+'° in your chosen darkness.');
  filter();
}

function filter() {
  const prior=field('first');
  const query=field('query'), category=field('group'), bright=+field('mag'), priority=$('priority').checked;
  matching=tracks.filter(t=>(!$('up').checked||t.best>=0) && matches(t.star,query,category,bright,priority));
  const order=field('sort');
  matching.sort((a,b)=>{
    const diff=order==='bright'?mag(a.star)-mag(b.star):order==='long'?b.length-a.length:order==='high'?b.peak-a.peak:0;
    return diff || (order==='bright'?b.peak-a.peak:0) || a.star.name.localeCompare(b.star.name);
  });
  text('count',count(matching.length)+' matching '+(matching.length===1?'entry':'entries'));
  $('first').replaceChildren(...matching.map(option));
  if(prior && matching.some(t=>String(t.star.id)===prior)) $('first').value=prior;
  $('first').disabled=!matching.length;
  $('random').disabled=matching.length<2;
  refreshOther(!ready);
  ready=true;
}

function option({star:s}){
  return new Option(s.name+(s.near?' · near '+s.near:'')+' · '+s.constellation+(s.duplicate?' · RA '+s.ra.toFixed(5)+'°':'')+(s.priority?' ★':''),s.id);
}

function refreshOther(pick=false){
  const prior=field('second');
  const query=field('other').trim();
  const others=(query?tracks.filter(t=>matches(t.star,query)):matching).filter(t=>String(t.star.id)!==field('first'));
  $('second').replaceChildren(new Option('One target only',''),...others.map(option));
  if (pick && others.length) $('second').selectedIndex=1;
  else if(prior && others.some(t=>String(t.star.id)===prior)) $('second').value=prior;
  $('second').disabled=!others.length || !matching.length;
  text('other-count',query?count(others.length)+' other matches across all groups, including targets outside your limits.':'Search all entries or choose a second match from your filtered list.');
  compare();
}

function compare() {
  const none=!matching.length;
  $('comparison').hidden=none;
  $('empty').hidden=!none;
  if(none) {
    text('empty',frames.every(f=>f.sun>darkness)
      ?'The Sun never gets that low on this night. Choose a brighter twilight, a different date or turn off the height and darkness filter.'
      :'No matching targets. Try a shorter name or reset the filters. Uncheck “Meets tonight’s limits” to inspect an object below your cutoff.');
    return;
  }
  if(field('first')===field('second')) $('second').value='';

  selection=[tracks[+field('first')]];
  if(field('second')) selection.push(tracks[+field('second')]);
  $('legend').replaceChildren(); $('jumps').replaceChildren();
  selection.forEach((t,i)=>{
    const badge=node('strong',(i?'B':'A')+' · '+t.star.name);
    badge.style.color=colours[i]; $('legend').append(badge);
    jump('Highest '+(i?'B':'A'),t.best);
  });
  const both=selection.length===2 ? windows(selection[0].heights.map((v,i)=>Math.min(v,selection[1].heights[i])),frames,limit,darkness):null;
  if(both) jump('Best together',both.best);
  text('overlap',both ? both.best<0?'The two targets never meet both limits at the same sample.':
    'Both meet the limits · '+slots(both)+' · Best together maximizes the lower target’s height.':'');
  if (both) {
    const [a,b]=selection.map(t=>coords(t.star));
    const sep=angularSeparation(a.ra,a.dec,b.ra,b.dec);
    $('overlap').append(sep<.01?' These entries may represent the same object.':' The targets are '+degree(sep)+' apart on the sky.');
  }
  $('time').max=frames.length-1;
  cursor=both?.best>=0?both.best:selection[0].best>=0?selection[0].best:frames.length>>1;
  const cards=selection.map((t,i)=>{
    const s=t.star, card=node('div',undefined,'v-card');
    const title=node('h3',(i?'B':'A')+' · '+s.name+(s.priority?' ★':''));
    title.style.color=colours[i];
    if(s.near) title.textContent+=' · near '+s.near;
    card.append(title,node('strong','', 'v-direction'),node('p', t.best<0?'No qualifying samples.':
      'Window · '+slots(t)+' · Highest at '+short(t.best)+' ('+degree(t.peak)+')'));
    const ranges=[s.bright!==null?s.bright+' '+s.brightBand:'',s.faint!==null?s.faint+' '+s.faintBand:''];
    if (ranges.some(Boolean)) card.append(node('p','Listed magnitudes · '+ranges.map((v,i)=>v|| (i?'faint end unknown':'bright end unknown')).join(' to ')));
    if (s.period) card.append(node('p','Cycle · '+(s.period<1?Number((24*s.period).toPrecision(4))+' hours':s.period+' days')));
    card.append(node('p',[s.constellation,...s.sections,s.type&&'Type '+s.type].filter(Boolean).join(' · '),'v-note'));
    const link=node('a','Plan in Nightfinder');
    link.className='v-night'; card.append(link);
    const d=node('details');d.append(node('summary','Coordinates'),node('p','RA '+s.ra+'° · Dec '+s.dec+'°'));
    card.append(d);return card;
  });
  $('details').replaceChildren(...cards);
  plot();
}

function jump(label,i) {
  const btn=node('button',label);
  btn.disabled=i===-1;
  btn.onclick=()=>{cursor=i;inspect();};
  $('jumps').append(btn);
}
const short=i=>clock.format(frames[i].date);
function slots(t) {
  const runs=t.runs.map(([start,end])=>start===end?short(start)+' only':short(start)+'–'+short(end));
  return runs.join(' / ')+(t.length?' (about '+duration(t.length)+')':'');
}

function svgNode(tag,attrs,value) {
  const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,v] of Object.entries(attrs)) n.setAttribute(key,v);
  if(value) n.textContent=value;
  return n;
}
let marker, x;
function plot(){
  if(!selection.length || panel.hidden || $('comparison').hidden || $('results').hidden) return;
  const width=Math.max($('plot').clientWidth,230), height=width<420?220:250;
  const start=32, right=width-19, base=height-29, last=frames.length-1;
  x=i=>start+(right-start)*i/last;
  const y=z=>base+(-10-z)*(base-9)/100;
  const svg=svgNode('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':'Height over 24 hours. Shaded teal marks your selected darkness. Use the slider for exact positions.'});
  for(let i=0;i<last;i++) {
    const fill=frames[i].sun<=darkness?'#094946':frames[i].sun<0?'#3b294f':'#291e33';
    svg.append(svgNode('rect',{x:x(i),y:7,width:x(i+1)-x(i)+.4,height:base-7,fill}));
  }
  for(const angle of [0,30,60,90]) {
    svg.append(svgNode('line',{x1:start,x2:right,y1:y(angle),y2:y(angle),stroke:'#806d87','stroke-width':angle===0?1.7:.6}),
      svgNode('text',{x:start-5,y:y(angle)+5,'text-anchor':'end',fill:'#e6dcea'},angle+'°'));
  }
  for(let i=0;i<=last;i+=width<420?36:24) {
    svg.append(svgNode('text',{x:x(i),y:height-8,'text-anchor':'middle',fill:'#e6dcea'},short(i)));
  }
  svg.append(svgNode('line',{x1:start,x2:right,y1:y(limit),y2:y(limit),stroke:'#ffe1bb','stroke-dasharray':'4 5'}));
  const clip=svgNode('clipPath',{id:'v-above'});
  clip.append(svgNode('rect',{x:start,y:0,width:right-start,height:y(0)}));
  svg.append(clip);
  selection.forEach((t,j)=>{
    const path=t.heights.map((h,i)=>[x(i),y(h)].join(',')).join(' ');
    svg.append(svgNode('polyline',{points:path,fill:'none','clip-path':'url(#v-above)',stroke:colours[j],'stroke-width':2.5,'stroke-dasharray':j?'8 3':'none'}));
  });
  marker=svgNode('line',{y1:4,y2:base,stroke:'#fff','stroke-width':1.6});
  svg.append(marker);
  svg.onpointerdown=e=>{const b=svg.getBoundingClientRect();cursor=Math.min(last,Math.max(0,Math.round(((e.clientX-b.left)*width/b.width-start)*last/(right-start))));inspect();};
  $('plot').replaceChildren(svg); inspect();
}

function inspect(){
  const f=frames[cursor];
  if (!f || !marker) return;
  const now=stamp.format(f.date);
  text('clock',now+' · Sun '+degree(f.sun)+(f.sun<=darkness?' · dark enough':' · brighter sky'));
  $('time').value=cursor; $('time').setAttribute('aria-valuetext',now);
  marker.setAttribute('x1',x(cursor));marker.setAttribute('x2',x(cursor));
  selection.forEach((t,i)=>{
    const opts={...place,...coords(t.star),date:f.date};
    const card=$('details').children[i];
    const h=equatorialToHorizontal(opts);
    card.querySelector('.v-direction').textContent=position(h)+(h.altitude>=limit && f.sun<=darkness?' · meets both limits':'');
    const allow=field('place')!=='custom' || $('share').checked;
    const link=card.querySelector('.v-night');
    link.href='https://coolcode.ca/nightfinder/'+(allow?planFragment(opts,f.date,t.star.name):'');
    link.textContent=allow?'Plan in Nightfinder':'Open Nightfinder without location';
  });
}

$('custom').onsubmit=e=>{e.preventDefault();renderSite();};
$('custom').oninput=()=>{$('share').checked=false;$('results').hidden=true;text('error','Choose Use location to update the chart.');$('error').hidden=false;};
$('place').onchange=()=>{$('share').checked=false;renderSite();};
$('share').onchange=inspect;
$('today').onclick=()=>renderSite(true);
$('day').onchange=()=>renderSite();
for(const key of ['limit','sun']) $(key).onchange=()=>{if(!$('results').hidden) recalculate();};
for(const key of ['group','mag','priority','sort','up']) $(key).onchange=filter;
$('query').oninput=filter;
$('first').onchange=()=>refreshOther();
$('other').oninput=()=>refreshOther(true);
$('second').onchange=compare;
$('time').oninput=()=>{cursor=+field('time');inspect();};
$('clear').onclick=()=>{
  for (const key of ['query','group','mag','other']) $(key).value='';
  $('sort').value='bright';$('up').checked=true;$('priority').checked=false;
  $('first').value='';$('second').value=''; ready=false;filter();
};
$('random').onclick=()=>{
  const random=Math.floor(Math.random()*(matching.length-1));
  const previous=$('first').selectedIndex;
  $('first').selectedIndex=random>=previous?random+1:random;
  refreshOther();
};

async function start(){
  if(loading || catalogue) return;
  loading=true;
  try {
    const response=await fetch('./variables.json');
    if(!response.ok)throw Error();
    const data=await response.json();
    if(!data.stars?.length || data.count!==data.stars.length)throw Error();
    const seen=new Map();
    for(const star of data.stars)seen.set(star.name,(seen.get(star.name)||0)+1);
    catalogue=data.stars.map((star,id)=>({...star,id,near:nearby(star,namedStars),duplicate:seen.get(star.name)>1}));
    const groups=[...new Set(catalogue.flatMap(row=>row.sections))].sort();
    for(const group of groups) $('group').add(new Option(group));
    config.locations.forEach((p,i)=>$('place').add(new Option(p.name,i)));
    $('place').add(new Option('My coordinates…','custom'));
    text('source',count(catalogue.length)+' target entries · ★ AAVSO priority · List checked '+data.checked.slice(0,10)+' UTC · Daily refresh');
    $('body').hidden=false;
    renderSite(true);
  } catch {
    text('source','The observing list could not load. Reload to retry or open the star wheel.');
  } finally { loading=false; }
}

function navigate() {
  const active=new URLSearchParams(location.search).get('view')==='variables' && !document.documentElement.classList.contains('sky-embed');
  panel.hidden=!active;
  document.getElementById('main').classList.toggle('v-active',active);
  $('planner').setAttribute('aria-current',active?'page':'false');
  $('classic').setAttribute('aria-current',active?'false':'page');
  if(active) {
    if(document.getElementById('sky-run').textContent.includes('Pause'))document.getElementById('sky-run').click();
    start();
    if(ready)plot();
  }
}
for(const tab of [$('classic'),$('planner')])tab.onclick=e=>{
  if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
  e.preventDefault();
  if(tab.getAttribute('aria-current')==='page') return;
  history.pushState({},'',tab.href);navigate();
};
window.addEventListener('popstate',navigate);
new ResizeObserver(()=>plot()).observe($('plot'));
navigate();
