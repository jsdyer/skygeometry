import test from "node:test";
import assert from "node:assert/strict";
import { config } from "../web/config.mjs";
import { equatorialToHorizontal, fixedJ2000, horizonCrossings, nextTransit, parseAngle, parseWallTime, visibility, wallTime } from "../web/model.mjs";
import { highestDark, localInstant, parsePlan, planFragment } from "../web/plan.mjs";

const close=(x,y,t=1e-7)=>assert.ok(Math.abs(x-y)<t,`${x} vs ${y}`);
const orion={date:new Date("2026-12-21T02:00:00Z"),latitude:49.105,longitude:-122.658,
  timeZone:"America/Vancouver",ra:5.588138888888889,dec:-5.391111111111111,epoch:"J2000"};

test("Orion from both coasts agrees with independent ERFA geometric directions",()=>{
  // Reference recipe in README. No refraction, proper motion or aberration.
  for(const [latitude,longitude,alt,az] of [[49.105,-122.658,-2.1991166324,95.6705970371],
    [44.649,-63.575,34.0001043971,145.5960086011]]){
    const h=equatorialToHorizontal({...orion,latitude,longitude});
    close(h.altitude,alt,0.0001);
    close(h.azimuth,az,0.0001);
  }
});

test("one fixed direction gives the same track, transit and crossings in either input frame",()=>{
  const h=equatorialToHorizontal(orion);
  const ofdate={...orion,epoch:"ofdate",ra:h.raOfDate,dec:h.decOfDate};
  close(fixedJ2000(ofdate).ra,orion.ra);
  const a=visibility(orion),b=visibility(ofdate);
  for(let i=0;i<a.length;i++)close(a[i].altitude,b[i].altitude);
  close(+nextTransit(orion),+nextTransit(ofdate),2);
  const x=horizonCrossings(orion,a),y=horizonCrossings(ofdate,b);
  assert.equal(x.length,2);
  for(let i=0;i<x.length;i++)close(+x[i].date,+y[i].date,2);
});

test("all demos resolve and demonstrate the stated horizon or darkness condition",()=>{
  for(const demo of config.demos){
    const place=config.locations.find(p=>p.name===demo.place), target=config.targets.find(t=>t.name===demo.target);
    const date=parseWallTime(demo.local,place.timeZone).date;
    const curve=visibility({...place,date,ra:parseAngle(target.ra,"ra"),dec:parseAngle(target.dec),epoch:target.epoch});
    const high=highestDark(curve);
    if(demo.id==="orion"){
      assert.equal(curve[high].date,"2026-12-21T07:50:00.000Z");
      close(curve[high].altitude,35.5,0.1);
    }
    if(demo.id==="summer")assert.equal(high,-1);
    if(demo.id==="andromeda")assert.ok(curve.every(p=>p.altitude>0));
    if(demo.id==="polaris")assert.ok(curve.every(p=>Math.abs(p.altitude-place.latitude)<1));
  }
  assert.equal(highestDark([{altitude:-1,sunAltitude:-40},{altitude:30,sunAltitude:10}]),-1);
});

test("local times respect Pacific year-round time and the second Halifax hour",()=>{
  assert.equal(wallTime(orion.date,orion.timeZone),"2026-12-20T19:00:00");
  assert.equal(localInstant(new Date("2026-11-01T05:30:00Z"),"America/Halifax").fold,"later");
  const edge=parseWallTime("2200-12-31T20:00","America/Halifax").date;
  assert.equal(visibility({...orion,date:edge}).length,145);
});

test("handoff preserves the inspected UTC time, J2000 direction and encoded name",()=>{
  const instant="2026-12-21T07:50:00.000Z",name="M42 & friends";
  const params=new URLSearchParams(planFragment(orion,instant,name).slice(1));
  const result=parsePlan(params);
  assert.equal(result.local,"2026-12-21T00:50:00");
  assert.equal(result.name,name);
  close(result.ra,orion.ra);
  for(const [field,value] of [["at","2026-02-30T00:00:00Z"],["lat",""],["zone","bad/zone"],["ra","25"],["dec","NaN"]]){
    const bad=new URLSearchParams(params);bad.set(field,value);
    assert.throws(()=>parsePlan(bad));
  }
});
