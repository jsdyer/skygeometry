import {$,el} from './ui.mjs'
import {shareLine} from './share.mjs'
import {destinations,loadTrip,otherStar,phase,totals,tripLink,matching} from './radio-model.mjs'

const fmt=n=>n.toLocaleString('en-CA')
const put=(id,txt)=>$(id).textContent=txt
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const years=n=>n.toFixed(1)+' years'
const birthday=n=>n===0?'birth':'age '+n

// The two tracks represent equal distances. Reveal only the part traversed.
function track(path,id) {
  const guide=$(path),stroke=$(id),len=guide.getTotalLength()
  stroke.setAttribute('d',guide.getAttribute('d'))
  stroke.style.strokeDasharray=len
  return (progress,active,colour)=>{
    stroke.style.strokeDashoffset=len*(1-progress)
    stroke.style.visibility=progress>0?'visible':'hidden'
    if(active) {
      const p=guide.getPointAtLength(len*progress)
      $('pulse').setAttribute('transform','translate('+p.x+' '+p.y+')')
      $('pulse').setAttribute('fill',colour)
    }
  }
}

function scene() {
  // Fixed decorative stars, deliberately separate from the actual sky chart.
  for(let i=1;i<=119;i++){
    const point=document.createElementNS('http://www.w3.org/2000/svg','circle')
    point.setAttribute('cx',Math.abs(Math.sin(i*72.7))*516)
    point.setAttribute('cy',(i*103)%255)
    point.setAttribute('r',.6+(i%5)*.28)
    point.setAttribute('opacity',.25+(i%6)*.1)
    $('dust').append(point)
  }
  const send=track('outbound','sendLine'),reply=track('inbound','replyLine')
  return (s,age,show)=>{
    const status=phase(s,age)
    send(show?status.sent:0,!status.arrived,'#76f6ed')
    reply(show?status.back:0,status.arrived,'#ffcf83')
    $('pulse').style.visibility=show?'visible':'hidden'
    put('sendTime',show?years(Math.min(age,s.years/2))+' →':'Message →')
    put('replyTime',show&&status.arrived?'← '+years(status.back*s.years/2):'← Reply')
  }
}

export function birthdayRadio(data,config,sourceBase,links) {
  const stars=destinations(data)
  const examples=config.examples.map(id=>stars.find(s=>s.id===id)).filter(Boolean)
  let draw
  let trip,frame,playing=false
  $('age').max=config.limit
  for(const age of new Set([0,10,25,50,75,config.limit].filter(n=>n<=config.limit))) {
    const b=el('button',age===0?'Birth':age)
    b.setAttribute('aria-label',age?'Set age to '+age:'Start at birth')
    b.onclick=()=>setAge(age)
    $('presets').append(b)
  }
  for(const [title,rows] of [['Try these',examples],['Other targets',stars.filter(s=>!examples.includes(s)).sort((a,b)=>a.label.localeCompare(b.label,'en'))]]) {
    const group=el('optgroup')
    group.label=title
    for(const s of rows)group.append(new Option(s.label,s.id))
    $('destination').append(group)
  }
  put('mathNote',fmt(stars.length)+' labels have a distance. We leave out '+fmt(data.length-stars.length)+' without one. A reply counts if the full trip fits by the selected age, before rounding times to one decimal place.')
  function display(age,elapsed=age) {
    draw(trip.star,elapsed,trip.answer)
    put('ageLabel',age===0?'Birth':'Age '+age)
    $('age').value=age
    for(const [key,n] of Object.entries(totals(stars,age))) {
      put(key,fmt(n))
      $(key+'Bar').style.width=(100*n/stars.length)+'%'
    }
    put('counterTitle','By '+birthday(age)+' · '+fmt(stars.length)+' target labels')
  }
  function stop(){
    cancelAnimationFrame(frame)
    playing=false
    put('replay','▶ Replay')
  }
  function run(){
    stop()
    if(reduce.matches||!trip.age)return
    const start=performance.now()
    playing=true
    put('replay','Skip to end')
    function animate(now){
      if(now>=start+3000) {
        stop()
        display(trip.age)
      } else {
        const elapsed=Math.max(0,(now-start)/3000*trip.age)
        display(Math.floor(elapsed),elapsed)
        frame=requestAnimationFrame(animate)
      }
    }
    frame=requestAnimationFrame(animate)
  }
  let offset=0
  function list(){
    if(!$('timings').open)return
    const rows=matching(stars,trip.age,$('stage').value),size=10
    const slice=rows.slice(offset,offset+size)
    const count=rows.length?(offset+1)+'–'+(offset+slice.length)+' of '+fmt(rows.length):'None'
    put('listCount',count+' by '+birthday(trip.age))
    $('earlier').disabled=!offset
    $('later').disabled=offset+size>=rows.length
    $('pages').hidden=rows.length<=size
    $('order').hidden=!rows.length
    $('sorted').replaceChildren(...slice.map(s=>{
      const button=el('button')
      button.append(el('span',s.label),el('b',years(s.years)+' ↗'))
      button.onclick=()=>{
        trip.star=s
        trip.answer=true
        trip.invalid=false
        paint()
        $('verdict').focus({preventScroll:true})
        $('radioBoard').scrollIntoView({block:'start'})
      }
      return button
    }))
  }
  $('timings').ontoggle=()=>{offset=0;list()}
  $('stage').onchange=()=>{offset=0;list()}
  function shift(delta){
    offset+=delta
    list()
    $('sorted').firstElementChild?.focus()
    $('timings').scrollIntoView({block:'nearest'})
  }
  $('earlier').onclick=()=>shift(-10)
  $('later').onclick=()=>shift(10)

  function paint(guess,publish=true){
    stop()
    const {star:s,age,answer,invalid}=trip
    const {arrived,received}=phase(s,age)
    const href=tripLink(trip)
    $('toRadio').href=href
    if(publish)history.replaceState(null,'',href)
    $('tripLinks').querySelector('input').hidden=true
    $('tripLinks').querySelector('[role=status]').textContent=''
    $('destination').value=s.id
    $('fallback').hidden=!invalid
    put('fallback','Unknown trip. Showing the available selection.')
    put('beacon',s.label)
    $('beacon').classList.toggle('long',s.label.length>10)
    offset=0
    list()
    $('play').hidden=answer
    $('reveal').hidden=!answer
    const sky=$('skyStar')
    sky.hidden=!links[s.id]
    if(!sky.hidden){
      sky.href='../#lightyears&'+new URLSearchParams({hyg:links[s.id][0],age})
      sky.textContent='Map '+s.label+' in Sky Geometry →'
    }
    $('logs').href='#'+new URLSearchParams({record:s.id})
    put('logs','Open '+s.label+' log →')
    put('prompt','Could a reply from '+s.label+' arrive by '+birthday(age)+'?')
    put('source','Table '+s.table+' · p. '+s.page+' ↗')
    $('source').href=sourceBase+'listen2019_tables.pdf#page='+s.page
    $('replay').hidden=reduce.matches||!age
    display(age)
    if(!answer)return
    const outcome=received?'Reply received':arrived?'Reply on its way':'Message outbound'
    put('feedback',(guess==null?'':guess===received?'Correct! · ':'Missed · ')+outcome)
    put('duration',years(s.years)+' round trip')
    const prefix=s.label+' is '+s.pc+' parsecs away. '
    const gap=Math.abs(s.years-age)
    const months=Math.round(gap*12)
    const interval=gap>=1?years(gap):months===0?'less than a month':'about '+months+(months===1?' month':' months')
    const result=gap===0?'The reply arrives exactly on time.':'The reply would arrive '+interval+(received?' before ':' after ')+birthday(age)+'.'
    put('difference',prefix+result)
  }

  function setAge(age,publish=true){
    trip.age=age
    trip.invalid=false
    paint(null,publish)
  }
  function select(star){
    trip={...trip,star,invalid:false,answer:false}
    paint()
  }
  function reveal(guess){
    trip.answer=true
    trip.invalid=false
    paint(guess)
    $('verdict').focus({preventScroll:true})
    $('radioBoard').scrollIntoView({block:'start'})
    run()
  }
  $('yes').onclick=()=>reveal(true)
  $('no').onclick=()=>reveal(false)
  // Commit once at the end of a drag, keeping the display live throughout.
  $('age').oninput=e=>setAge(+e.target.value,false)
  $('age').onchange=()=>history.replaceState(null,'',tripLink(trip))
  $('destination').onchange=e=>select(stars.find(s=>s.id===e.target.value))
  $('another').onclick=()=>select(otherStar(stars,trip.star))
  $('retry').onclick=()=>{select(trip.star);$('yes').focus()}
  $('nextStar').onclick=()=>{
    select(examples[(examples.indexOf(trip.star)+1)%examples.length]||otherStar(stars,trip.star))
    $('destination').focus()
  }
  $('replay').onclick=()=>{
    if(playing){stop();display(trip.age)}
    else run()
  }
  reduce.onchange=()=>{if(!$('radioView').hidden)paint()}
  shareLine($('tripLinks'),()=>location.href,'Copy link')
  function open(){
    stop()
    const sky=new URLSearchParams(location.hash.slice(1)).has('record')
    $('observatory').hidden=!sky
    $('radioView').hidden=sky
    $(sky?'toSky':'toRadio').setAttribute('aria-current','page')
    $(sky?'toRadio':'toSky').removeAttribute('aria-current')
    if(!sky){
      draw??=scene()
      trip=loadTrip(location.hash,stars,config)
      paint()
    }
  }
  window.addEventListener('hashchange',()=>{
    open()
    $('modes').scrollIntoView({block:'start'})
  })
  open()
  $('loading').hidden=true
}
