import {localFormatter} from './local-time.mjs';
import {config} from './config.mjs';
import {visibility,parseWallTime,wallTime} from './model.mjs';
import {highestDark,light,planFragment} from './plan.mjs';
import {sky,targets} from './wheel-model.mjs';
import {draw} from './wheel-art.mjs';

const $=id=>document.getElementById('sky-'+id);
const panel=document.getElementById('play'),embed=document.documentElement.classList.contains('sky-embed');
const disc=$('disc'),step=600000;
let start=Date.parse('2026-12-21T02:00Z'),index=21,timer,path,stars=[],best;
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
function show(){
  const h=path[index],date=new Date(h.date),zone=place().timeZone;
  stars=sky(place(),date);
  draw(disc,stars,path,name(),h.sunAltitude);
  const clock=localFormatter('en-CA',{timeZone:zone,month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'shortOffset'}).format(date);
  $('clock').textContent=clock+' · '+light(h.sunAltitude);
  $('time').value=index;$('time').setAttribute('aria-valuetext',clock);
  const az=h.azimuth,dir=['N','NE','E','SE','S','SW','W','NW'][Math.round(az/45)%8];
  const position=h.altitude<0?Math.abs(h.altitude).toFixed(1)+'° below the horizon':
    h.altitude.toFixed(1)+'° up'+(az===null?'':', '+dir+' ('+Math.round(az)%360+'° true)');
  const summary=name()+' · '+position+'.'+(best<0?' No sample is both above the horizon and in astronomical darkness.':'');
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
  $('day').value=wallTime(new Date(start),place().timeZone).slice(0,10);
  show();
}
function seek(i){stop();index=Math.max(0,Math.min(144,i));show()}
$('place').onchange=$('target').onchange=reset;
$('time').oninput=()=>seek(+$('time').value);
$('best').onclick=()=>seek(best);
$('now').onclick=()=>{start=Math.floor(Date.now()/60000)*60000;index=0;reset()};
$('day').onchange=()=>{
  if(!$('day').value||!$('day').validity.valid)return;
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
  if(!drag||Math.abs(e.clientX-drag.x)<6)return;
  drag.moved=true;seek(drag.index+Math.round((e.clientX-drag.x)*144/disc.clientWidth));
};
disc.onpointercancel=()=>{drag=null};
disc.onpointerup=e=>{
  if(!drag)return;
  const moved=drag.moved;drag=null;if(moved)return;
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
panel.ontoggle=()=>{if(panel.open){if(!path)reset()}else stop()};
document.querySelector('a[href="#play"]').addEventListener('click',()=>{panel.open=true});
window.addEventListener('hashchange',openWheel);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
if(!location.hash)panel.open=true;
openWheel();
