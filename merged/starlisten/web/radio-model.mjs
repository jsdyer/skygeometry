import {roundTrip} from './model.mjs'

// The source can repeat a pointing or leave its distance blank.
// The edition check also verifies agreement among distances within a label.
export function destinations(rows) {
  return rows.flatMap(row=>{
    const o=row.obs.find(obs=>Number.isFinite(obs[4]) && obs[4]>0)
    if (!o) return []
    return [{id:row.name,label:row.label||row.name,pc:o[4],page:o[5],table:o[0],years:roundTrip(o[4])}]
  }).sort((a,b)=>a.years-b.years||a.id.localeCompare(b.id,'en'))
}

export function totals(stars,age) {
  let reached=0,returned=0
  for (const s of stars) {
    if (s.years/2<=age) reached++
    if (s.years<=age) returned++
  }
  return {reached,returned}
}

export function phase(star,age) {
  const legs=2*age/star.years
  return {
    sent:Math.min(legs,1),back:Math.max(0,Math.min(legs-1,1)),
    received:age>=star.years,arrived:age>=star.years/2
  }
}

export function loadTrip(hash,stars,config) {
  const params=new URLSearchParams(hash.replace(/^#/,''))
  const selected=stars.find(s=>s.id===params.get('target'))
  const input=params.get('radio')
  const valid=/^\d{1,3}$/.test(input)&&Number(input)<=config.limit
  const star=selected||stars.find(s=>s.id===config.target)||stars[0]
  const age=valid?Number(input):config.age
  const invalid=(params.has('target')&&!selected)||(params.has('radio')&&!valid)
  return {age,star,invalid,answer:!invalid&&params.get('view')==='answer'}
}

export function tripLink(trip) {
  return '#'+new URLSearchParams({
    radio:trip.age,target:trip.star.id,view:trip.answer?'answer':'play'
  })
}

export function otherStar(stars,current,random=Math.random) {
  const options=stars.filter(s=>s!==current)
  return options[Math.floor(random()*options.length)]||current
}


export function matching(stars,age,stage) {
  return stars.filter(s=>{
    const status=phase(s,age)
    if (stage==='home') return status.received
    if (stage==='return') return status.arrived&&!status.received
    return !status.arrived
  })
}
