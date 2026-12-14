import test from "node:test";
import assert from "node:assert/strict";
import { ridgeAt, readSkyline, sameSite } from "../web/skyline.mjs";
import { visibility } from "../web/model.mjs";
import { parsePlan } from "../web/plan.mjs";

// Banff, PVGIS 2026-12-13. Data and calculations based on PVGIS – © European Union, Joint Research Centre.
const angles = [13.8,14.5,10.3,5.7,5,3.4,3.8,6.1,6.5,8.8,12.2,14.1,13.4,12.2,10.7,8.4,14.1,11.5,8,3.8,2.7,4.2,7.6,9.9,11.5,13.8,15.7,15.3,13,10.7,8,7.6,3.8,4.2,4.6,4.6,4.6,6.5,9.5,11.5,13.4,13,9.2,8.4,6.9,8.8,10.3,11.5];
const data = {
  format:"sunledger-skyline-v1", latitude:51.1784, longitude:-115.5708, timeZone:"America/Edmonton",
  model:"PVGIS", bearings:"degrees-clockwise-from-true-north", heights:"degrees-above-horizontal",
  samples:angles.map((v,i)=>[7.5*i,v]),
};
const read = patch => readSkyline(JSON.stringify({...data,...patch}));

test("Banff east, across north, and undefined bearings", () => {
  const terrain=read().angles;
  assert.equal(5 - ridgeAt(terrain,90), -8.4);
  assert.equal(ridgeAt(terrain,360),13.8);
  assert.equal(ridgeAt(terrain,-3.75),12.65);
  assert.equal(ridgeAt(terrain,null),null);
  const mapzen = read({model:"Mapzen", samples:Array.from({length:360},(_,i)=>[i,-1])});
  assert.equal(ridgeAt(mapzen.angles,254),-1);
});

test("Orion clears Banff’s interpolated skyline between samples", () => {
  const site = parsePlan(new URLSearchParams("lat=51.1784&lon=-115.5708&zone=America%2FEdmonton&at=2026-12-22T02%3A30%3A00Z&ra=5.588139&dec=-5.391111&name=Orion+Nebula"));
  assert.ok(sameSite(read(),site));
  assert.ok(!sameSite(read(),{...site,longitude:-115.5708001}));
  assert.ok(!sameSite(read(),{...site,latitude:51.1784001}));
  const p = visibility(site,10);
  const ridge = i=>ridgeAt(angles,p[i].azimuth);
  assert.equal(p[0].altitude.toFixed(2),"7.15");
  assert.equal(ridge(0).toFixed(2),"9.83");
  assert.equal((p[3].altitude-ridge(3)).toFixed(2),"2.02");
});

test("reject unrelated files, swapped conventions, shuffled samples and invalid values", () => {
  for(const patch of [{format:"other"}, {model:"other"}, {latitude:null}, {longitude:181},
    {timeZone:"Bad/Zone"}, {bearings:"magnetic"}, {heights:"radians"}, {samples:data.samples.slice(1)},
    {samples:data.samples.toReversed()}, {samples:[[0,91],...data.samples.slice(1)]}])
    assert.throws(()=>read(patch));
  assert.throws(()=>readSkyline(" ".repeat(65537)),/64 KiB/);
  assert.throws(()=>readSkyline("solar,path"),/Skyline JSON/);
});
