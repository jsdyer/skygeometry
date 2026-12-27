import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {destinations,totals,phase,loadTrip,tripLink,otherStar,matching} from '../web/radio-model.mjs'

const read=name=>JSON.parse(readFileSync(new URL('../web/data/'+name+'.json',import.meta.url)))
const rows=read('targets'),config=read('radio')
const stars=destinations(rows)
const vega=stars.find(s=>s.id==='HIP91262')

test('one destination per exact label, with positive printed distance',()=>{
  assert.equal(stars.length,1284)
  assert.equal(rows.length-stars.length,36)
  assert.equal(new Set(stars.map(s=>s.id)).size,stars.length)
  assert.equal(stars[0].id,'ProxCen')
  assert.equal(stars.at(-1).years,326.156)
  assert.ok(stars.every((s,i)=>!i||s.years>=stars[i-1].years))
  assert.ok(config.examples.every(id=>stars.some(s=>s.id===id)))
  assert.equal(new Set(config.examples).size,config.examples.length)
  assert.ok(stars.some(s=>s.id===config.target))
  assert.ok(Number.isInteger(config.limit)&&config.limit<=999&&config.limit>=config.age&&config.age>=0)
  const extra=destinations([
    {name:'Blank',obs:[[2,1,1,1,null,1]]},
    {name:'Added',obs:[[1,0,0,0,null,3],[2,1,2,3,1,12],[2,4,5,6,1,13]]}
  ])
  assert.deepEqual(extra,[{id:'Added',label:'Added',pc:1,table:2,page:12,years:6.52312}])
})

test('Vega misses 50, with immediate turnaround counted as departure',()=>{
  assert.equal(vega.pc,7.75)
  assert.equal(vega.table,2)
  assert.equal(vega.page,35)
  assert.equal(vega.years.toFixed(5),'50.55418')
  assert.deepEqual(phase(vega,0),{sent:0,back:0,received:false,arrived:false})
  assert.deepEqual(phase(vega,vega.years/2),{sent:1,back:0,received:false,arrived:true})
  assert.deepEqual(phase(vega,vega.years),{sent:1,back:1,received:true,arrived:true})
  assert.equal(phase(vega,50).received,false)
  assert.equal(phase(vega,51).received,true)
  assert.equal(phase({years:50.01},50).received,false)
  assert.equal(phase({years:49.99},50).received,true)
})

test('all ages agree with distances in parsecs, labels partition exactly once',()=>{
  assert.deepEqual(totals(stars,0),{reached:0,returned:0})
  assert.deepEqual(totals(stars,50),{reached:375,returned:95})
  assert.equal(totals(stars,10).returned,2)
  assert.equal(totals(stars,30).returned,37)
  for(let age=0;age<=config.limit;age++) {
    const {reached,returned}=totals(stars,age)
    assert.equal(reached,stars.filter(s=>s.pc*3.26156<=age).length)
    assert.equal(returned,stars.filter(s=>s.pc*3.26156*2<=age).length)
    const home=matching(stars,age,'home'),back=matching(stars,age,'return')
    assert.equal(home.length,returned)
    assert.equal(back.length+returned,reached)
    assert.deepEqual([...home,...back,...matching(stars,age,'send')],stars)
  }
})

test('only public trip settings are shared, unknown settings fall back to play',()=>{
  const trip=loadTrip('#radio=50&target=HIP91262&view=answer&guess=miss',stars,config)
  assert.equal(tripLink(trip),'#radio=50&target=HIP91262&view=answer')
  assert.deepEqual(loadTrip(tripLink(trip),stars,config),trip)
  assert.equal(loadTrip('#radio=0&target=ProxCen&view=answer',stars,config).age,0)
  for(const hash of ['#radio=-1','#radio=1.3','#radio=101','#target=absent','#radio=']){
    const chosen=loadTrip(hash+'&view=answer',stars,config)
    assert.equal(chosen.answer,false)
    assert.equal(chosen.invalid,true)
  }
  assert.equal(otherStar(stars,vega,()=>.99999),stars.at(-1))
  assert.equal(otherStar([vega],vega),vega)
})
