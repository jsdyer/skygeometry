import {config} from './config.mjs';
import {describe,matchStars,shell,polar,journey,radioTrip} from './light-model.mjs';
import {followNearby} from './wheel.mjs';
const get=id=>document.getElementById('ly-'+id);
const panel=document.getElementById('lightyears'), year=get('year'), slider=get('slider');
const filter=get('filter'),pick=get('pick'),place=get('place'),canvas=get('map');
const now=Date.now(),today=new Date(now).toISOString().slice(0,10);
let stars,active,hits,rows,positions=[],loading=false;
let radio=new Map(),radioStars=[],limit;
const label=s=>s.proper?s.proper+' · '+s.code:s.code;
const point=s=>label(s)+' · '+s.ly.toFixed(2)+' ly';
const city=()=>config.locations[+place.value];
function draw(){
  const ctx=canvas.getContext('2d');
  ctx.setTransform(2,0,0,2,450,450);
  ctx.clearRect(-225,-225,450,450);
  const {near,far,mid}=shell(+year.value,now);
  const max=Math.ceil(Math.max(5,far*1.27,active.ly*1.15)/5)*5;
  const r=199/max;
  const circle=(x,y,r,col,stroke=0)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
    if(stroke){ctx.lineWidth=stroke;ctx.strokeStyle=col;ctx.stroke()}
    else{ctx.fillStyle=col;ctx.fill()}
  };
  const gradient=ctx.createRadialGradient(0,0,0,0,0,199);
  gradient.addColorStop(0,'#203b66');gradient.addColorStop(1,'#060f22');
  circle(0,0,200,gradient);
  const step=max>100?25:max>42?10:max>15?5:max>6?2:1;
  for(let d=step;d<=max;d+=step)circle(0,0,d*r,'#607c9a55',.8);
  circle(0,0,mid*r,'#6ceede40',Math.max(3,(far-near)*r));
  circle(0,0,mid*r,'#6af4d9',1.4);
  positions=[];
  for(const s of rows){
    if(s.ly>max)continue;
    const [x,y]=polar(s,r),inBand=s.left===+year.value;
    positions.push([x,y,s]);
    circle(x,y,inBand?3:Math.max(.65,2.15-s.mag*.14),inBand?'#b9fff2':'#c5daf2a6');
  }
  const [x,y]=polar(active,r);
  ctx.lineWidth=1.5;ctx.strokeStyle='#ffcb73';
  ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(x,y);ctx.stroke();ctx.setLineDash([]);
  circle(0,0,5,'#92cbff');circle(x,y,8,'#ffcf7e',2.2);circle(x,y,3,'#ffcf7e');
  ctx.font='600 14px system-ui';ctx.textAlign='center';
  const caption=(t,x,y,c)=>{
    ctx.lineWidth=4;ctx.strokeStyle='#081328';ctx.strokeText(t,x,y);
    ctx.fillStyle=c;ctx.fillText(t,x,y);
  };
  caption('Earth',0,y>0?-12:21,'#d3e8ff');
  caption(active.name,Math.max(-152,Math.min(152,x)),y>0?y+20:y-13,'#ffdc98');
  caption('Outer ring · '+max+' light-years',0,220,'#afcae5');
  canvas.setAttribute('aria-label','Earth at centre. Light from '+year.value+' reaches '+near.toFixed(2)+' to '+far.toFixed(2)+' light-years. Selected '+point(active));
}
const when=instant=>new Date(instant).getUTCFullYear();
function showRadio(trip){
  const match=radio.get(active.id);
  const links=get('radio');
  links.hidden=!trip||!radioStars.length;
  if(links.hidden)return;
  const demo=match?.pc ? active : radioStars.find(s=>s.proper==='Vega')||radioStars[0];
  const {target,pc}=radio.get(demo.id);
  const example=radioTrip(target,trip.sent,now,limit);
  const note=get('radio-note');
  if(match?.pc){
    note.textContent='Same star, two catalogues. HYG lists '+active.pc+' pc and Breakthrough Listen lists '+pc+' pc. Their round-trip estimates can differ.';
  }else{
    note.textContent=match?'The telescope log has no distance for this star.':'This star has no matching radio target.';
    note.textContent+=' Try '+demo.name+' or select Radio targets above.';
  }
  if(!example)note.textContent+=' Pick a departure within the last '+limit+' years to take its age into the game.';
  get('play').href=example?.href||'./starlisten/#'+new URLSearchParams({target});
  get('play').textContent='Try '+demo.name+(example?' at '+(example.age?'age '+example.age:'birth'):'')+' →';
  get('log').href='./starlisten/#'+new URLSearchParams({record:match?.target||target});
  get('log').textContent='Open '+(match?active.name:demo.name)+' log →';
}
function flight(){
  const input=get('sent');
  get('destination').textContent=active.name;
  const trip=input.validity.valid&&journey(input.value,active.ly,now);
  get('route').hidden=!trip;
  showRadio(trip);
  if(!trip){get('trip').textContent='Choose a valid date between 1800 and 2200.';return}
  get('from').textContent=when(trip.sent);
  get('there').textContent='≈ '+when(trip.arrives);
  get('back').textContent='≈ '+when(trip.returns);
  get('route').style.setProperty('--completed',(100*trip.fraction)+'%');
  const phase={waiting:'Departure is in the future.',outbound:'The flash would still be on the way to the star.',return:'The reply would be on its way back.',home:'The reply could already have reached Earth.'};
  get('trip').textContent=phase[trip.phase]+' Round trip ≈ '+(active.ly*2).toFixed(2)+' years.';
}
function startYear(){
  get('sent').value=slider.value+'-01-01';
  flight();
}
function choose(){
  active=hits.find(s=>s.id===+pick.value)||hits[0];
  const height=90-Math.abs(city().latitude-active.dec);
  get('info').textContent=label(active)+' · '+active.con+' · magnitude '+active.mag.toFixed(1)+'. Light reaching it today would have left Earth around '+active.left+'.';
  get('observe').textContent=(height>0?'Climbs to about '+height.toFixed(1)+'° above the horizon.':'Stays below the horizon at this latitude. Try a different star.')+
    (active.mag>6?' Generally too faint for the unaided eye.':' Visibility depends on sky conditions.');
  if(!get('sent').value||get('sent').dataset.auto==='yes')startYear();else flight();
  draw();
}
function update(id){
  if(!year.value||!year.validity.valid)return;
  const result=matchStars(filter.value==='radio'?radioStars:stars,+year.value,now,filter.value,city().latitude);
  hits=result.hits;rows=result.rows;
  const {near,far}=shell(+year.value,now);
  slider.value=year.value;
  get('distance').textContent=near.toFixed(2)+'–'+far.toFixed(2)+' light-years';
  get('summary').textContent=result.exact?result.exact+' estimated '+(result.exact===1?'match':'matches')+' for '+year.value+' · brightest first.':
    'No matches in this selection for '+year.value+'. Showing the nearest distances instead.';
  pick.replaceChildren(...hits.map(s=>new Option(point(s),s.id)));
  if(hits.some(s=>s.id===id))pick.value=id;
  choose();
}
function focusStar(s){
  year.value=s.left;
  filter.value='all';
  update(s.id);
  get('search').value='';get('found').replaceChildren();
  get('answer').scrollIntoView({block:'center'});
}
function search(){
  const q=get('search').value.trim().toLocaleLowerCase().replaceAll(' ','');
  const results=get('found');results.replaceChildren();
  if(!q)return;
  const matches=stars.filter(s=>(s.proper+' '+s.code+' HYG '+s.id).toLocaleLowerCase().replaceAll(' ','').includes(q));
  if(!matches.length)results.textContent='No matches within 50 parsecs in this catalogue. Try another star or identifier.';
  for(const s of matches.slice(0,8)){
    const btn=document.createElement('button');
    btn.textContent=label(s)+' · '+s.left;btn.onclick=()=>focusStar(s);
    results.append(btn);
  }
  if(matches.length>8)results.append('Showing 8 of '+matches.length+'. Type more to narrow the list.');
}
function openRadioStar(){
  const params=new URLSearchParams(location.hash.slice(1));
  const s=stars.find(star=>star.id===Number(params.get('hyg'))&&radio.has(star.id));
  if(!s)return;
  const age=params.get('age');
  const hasAge=/^\d{1,3}$/.test(age)&&Number(age)<=limit;
  get('sent').dataset.auto=hasAge?'no':'yes';
  if(hasAge)get('sent').value=(when(now)-Number(age))+'-01-01';
  focusStar(s);
}
async function loadRadio(list){
  // Leave the original chart usable even if the optional radio index fails.
  try{
    const [links,config]=await Promise.all(['sky-links','radio'].map(async key=>{
      const r=await fetch('./starlisten/data/'+key+'.json');
      if(!r.ok)throw Error();
      return r.json();
    }));
    radio=new Map(Object.entries(links).map(([target,[id,pc]])=>[id,{target,pc}]));
    radioStars=list.filter(s=>radio.get(s.id)?.pc);
    limit=config.limit;
    if(!radioStars.length)return;
    const option=get('radio-filter');
    option.textContent='Radio targets ('+radioStars.length.toLocaleString('en-CA')+')';
    option.hidden=false;
  }catch{radioStars=[]}
}
async function load(){
  if(stars||loading)return;
  loading=true;
  try{
    const response=await fetch('./data/nearby.json');
    if(!response.ok)throw Error();
    const list=(await response.json()).stars.map(r=>describe(r,now));
    if(!list.length)throw Error();
    await loadRadio(list);
    stars=list;
    get('method').textContent=stars.length.toLocaleString('en-CA')+' entries · light arriving on '+today+' UTC according to your device. The catalogue is incomplete, particularly for dim stars.';
    for(const el of [year,slider]){
      el.min=stars.at(-1).left;el.max=today.slice(0,4);el.value='1986';
    }
    config.locations.forEach((p,i)=>place.add(new Option(p.name,i)));
    place.value=document.getElementById('sky-place').value;
    get('status').hidden=true;get('body').hidden=false;
    get('sent').dataset.auto='yes';
    get('sent').oninput=()=>{get('sent').dataset.auto='no';flight()};
    get('event').onclick=()=>{get('sent').dataset.auto='yes';startYear()};
    get('now').onclick=()=>{get('sent').dataset.auto='no';get('sent').value=today;flight()};
    update();
    openRadioStar();
    year.oninput=()=>update();
    year.onchange=()=>{if(!year.value||!year.validity.valid)year.reportValidity()};
    slider.oninput=()=>{year.value=slider.value;update()};
    filter.onchange=()=>update();
    pick.onchange=choose;
    place.onchange=()=>update(active.id);
    get('search').oninput=search;
    for(const b of panel.querySelectorAll('[data-light-year]')){
      b.onclick=()=>{year.value=b.dataset.lightYear;update()};
    }
    canvas.onclick=e=>{
      const box=canvas.getBoundingClientRect();
      const x=(e.clientX-box.left)/box.width*450-225,y=(e.clientY-box.top)/box.height*450-225;
      let best=12,star;
      for(const [a,b,s] of positions){
        const d=Math.hypot(x-a,y-b);
        if(d<best){best=d;star=s}
      }
      if(star)focusStar(star);
    };
    get('follow').onclick=()=>{
      location.hash='play';toggle();
      followNearby(active,place.value);
    };
  } catch{
    stars=null;get('body').hidden=true;get('status').hidden=false;
    get('status').textContent='The nearby star catalogue could not load. Reopen this view to retry.';
  } finally{loading=false}
}
function toggle(){
  const open=/^#lightyears(?:&|$)/.test(location.hash)&&!document.documentElement.classList.contains('sky-embed');
  panel.hidden=!open;
  document.getElementById('main').classList.toggle('light-view',open);
  document.getElementById('light-view').setAttribute('aria-current',String(open));
  document.getElementById('normal-view').setAttribute('aria-current',String(!open));
  if(open){
    document.getElementById('play').open=false;
    document.querySelector('.sky-nav').scrollIntoView({block:'nearest'});
    if(stars)openRadioStar();else load();
  }
}
window.addEventListener('hashchange',toggle);
toggle();
