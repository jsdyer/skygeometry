import {localFormatter} from './local-time.mjs';
import {config} from './config.mjs';
import {visibility,parseWallTime,wallTime} from './model.mjs';
import {highestDark,light,planFragment} from './plan.mjs';
import {sky,targets,skyBands} from './wheel-model.mjs';
import {draw} from './wheel-art.mjs';

const $=id=>document.getElementById('sky-'+id);
const panel=document.getElementById('play'),embed=document.documentElement.classList.contains('sky-embed');
const disc=$('disc'),step=600000;
const winter=Date.parse('2026-12-21T02:00Z');
let start=winter,index=21,timer,path,stars=[],best,clockFormat;
const place=()=>config.locations[+$('place').value];
const name=()=>$('target').value;
const options=()=>({...place(),...targets.get(name()),date:new Date(start)});
config.locations.forEach((p,i)=>$('place').add(new Option(p.name,i)));
const favourites=['Orion Nebula · M42','Andromeda Galaxy · M31','Polaris','Sirius','Vega'];
for(const key of new Set([...favourites,...targets.keys()]))
  if(targets.has(key)) $('target').add(new Option(key,key));
function stop(){
  clearInterval(timer);timer=null;$('run').textContent='▶ Play';
}
function timeline(){
  const timeZone=place().timeZone;
  clockFormat=localFormatter('en-CA',{timeZone,month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'shortOffset'});
  // Include offsets when a local hour repeats or is skipped in this window.
  const zone=localFormatter('en-CA',{timeZone,hour:'numeric',timeZoneName:'shortOffset'});
  const offset=h=>zone.formatToParts(new Date(h.date)).find(p=>p.type==='timeZoneName')?.value;
  const short=localFormatter('en-CA',{timeZone,month:'short',day:'numeric',hour:'numeric',minute:'2-digit',
    timeZoneName:offset(path[0])===offset(path.at(-1))?undefined:'shortOffset'});
  const stamp=i=>short.format(new Date(path[i].date));
  const last=path.length-1, bands=skyBands(path);
  const colours={down:'#475370',bright:'#a291d8',dark:'#6fe6ce'};
  const stops=bands.map(({state,start,end})=>
    colours[state]+' '+Math.max(0,100*(start-.5)/last)+'% '+Math.min(100,100*(end+.5)/last)+'%');
  $('time').style.setProperty('--bands','linear-gradient(to right,'+stops.join(',')+')');
  $('first').textContent=stamp(0);
  $('last').textContent=stamp(last);
  const windows=bands.filter(b=>b.state==='dark').map(b=>
    b.start===b.end?stamp(b.start):stamp(b.start)+' to '+stamp(b.end));
  $('window').textContent=windows.length?'Up in darkness (teal, every 10 min) · '+windows.join(' / ')+' · Highest at '+stamp(best):
    path.every(p=>p.altitude<0)?'This target stays below the horizon here. Try another star or city.':
    path.every(p=>p.sunAltitude>-18)?'The Sun never gets 18° below the horizon in this window. Try a different date.':
    'The target is below the horizon during astronomical darkness in this window.';
}
function show(){
  const h=path[index],date=new Date(h.date);
  stars=sky(place(),date);
  draw(disc,stars,path,name(),h.sunAltitude);
  const clock=clockFormat.format(date);
  panel.querySelector('.wheel-kicker').textContent=start===winter?'Winter example · Sky Geometry':'24-hour view · Sky Geometry';
  $('clock').textContent=clock+' · '+light(h.sunAltitude);
  $('time').value=index;$('time').setAttribute('aria-valuetext',clock);
  const az=h.azimuth,dir=['N','NE','E','SE','S','SW','W','NW'][Math.round(az/45)%8];
  const position=h.altitude<0?Math.abs(h.altitude).toFixed(1)+'° below the horizon':
    h.altitude.toFixed(1)+'° up'+(az===null?'':', '+dir+' ('+Math.round(az)%360+'° true)');
  const summary=name()+' · '+position+'.'+(h.altitude<0?' It is off the map at this time.':h.sunAltitude>=0?' The map shows its position even in daylight.':'');
  $('position').textContent=summary;disc.setAttribute('aria-label',place().name+'. '+clock+'. '+summary);
  const fragment=planFragment(options(),date,name());
  $('detail').href='./'+fragment;
  $('detail').target=embed?'_blank':'_self';
  $('night').href='https://coolcode.ca/nightfinder/'+fragment;
  const archive=targets.get(name()).archive;
  $('photo').hidden=!archive;
  if(archive){
    $('photo').href='https://coolcode.ca/skyarchive/?q='+archive;
    $('photo').textContent='See '+archive+' telescope images in Sky Archive →';
  }
}
function reset(){
  stop();path=visibility(options(),10);best=highestDark(path);
  $('best').disabled=best<0;
  timeline();
  $('day').value=wallTime(new Date(start),place().timeZone).slice(0,10);
  show();
}
function seek(i){stop();index=Math.max(0,Math.min(144,i));show()}
$('place').onchange=$('target').onchange=reset;
$('time').oninput=()=>seek(+$('time').value);
$('best').onclick=()=>seek(best);
$('now').onclick=()=>{index=72;start=Math.floor(Date.now()/60000)*60000-index*step;reset()};
$('example').onclick=()=>{
  $('place').value='0';$('target').selectedIndex=0;
  start=winter;index=21;reset();
};
$('day').onchange=()=>{
  if(!$('day').value||!$('day').validity.valid){
    $('day').value=wallTime(new Date(start),place().timeZone).slice(0,10);return;
  }
  start=+parseWallTime($('day').value+'T12:00',place().timeZone).date;index=48;reset();
};
$('run').onclick=()=>{
  if(timer)return stop();
  if(index===144)index=0;
  $('run').textContent='Ⅱ Pause';
  timer=setInterval(()=>{index++;show();if(index===144)stop()},140);
};
let drag;
disc.onpointerdown=e=>{stop();drag={x:e.clientX,y:e.clientY,index};disc.setPointerCapture(e.pointerId)};
disc.onpointermove=e=>{
  if(!drag||(!drag.moved&&Math.abs(e.clientX-drag.x)<6))return;
  drag.moved=true;seek(drag.index+Math.round((e.clientX-drag.x)*144/disc.clientWidth));
};
disc.onpointercancel=()=>{drag=null};
disc.onpointerup=e=>{
  if(!drag)return;
  const moved=drag.moved||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>10;drag=null;if(moved)return;
  const box=disc.getBoundingClientRect(),x=(e.clientX-box.left)/box.width*480-240,y=(e.clientY-box.top)/box.height*480-240;
  let nearest=15,pick;
  for(const p of stars){
    const d=Math.hypot(p.x*199-x,p.y*199-y);
    if(d<nearest){pick=p;nearest=d}
  }
  if(pick){$('target').value=pick.name;reset()}
};
for(const link of panel.querySelectorAll('a')){
  link.target='_blank';link.rel='noopener';
}
function openWheel(){
  if(embed||location.hash==='#play'){
    panel.open=true;
    if(!embed)panel.scrollIntoView({block:'start'});
  }
}
$('detail').addEventListener('click',stop);
panel.ontoggle=()=>{if(panel.open){if(!path)reset()}else stop()};
for(const a of document.querySelectorAll('a[href="#play"]')) a.addEventListener('click',()=>{panel.open=true});
window.addEventListener('hashchange',openWheel);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
if(!location.hash)panel.open=true;
openWheel();

// Add only the selected HYG direction to the wheel. The IAU base map stays intact.
let nearby;
export function followNearby(star, city) {
  if(nearby){targets.delete(nearby.value);nearby.remove()}
  const key=(star.proper||star.code)+' · HYG '+star.id;
  targets.set(key,{ra:star.ra,dec:star.dec,mag:star.mag});
  nearby=new Option(key,key);
  $('target').add(nearby);$('target').value=key;
  $('place').value=city;
  start=Math.floor(Date.now()/60000)*60000;index=0;
  panel.open=true;reset();
  seek(best>=0?best:path.reduce((a,b,i)=>b.altitude>path[a].altitude?i:a,0));
  panel.scrollIntoView({block:'start'});
}
