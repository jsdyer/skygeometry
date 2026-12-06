import test from 'node:test';
import assert from 'node:assert/strict';
import {sky,project,targets,patterns} from '../web/wheel-model.mjs';
import {config} from '../web/config.mjs';

test('overhead map has east left, west right and zenith at the centre',()=>{
  assert.equal(project({altitude:0,azimuth:90}).x,-1);
  assert.equal(project({altitude:45,azimuth:270}).x,.5);
  assert.equal(project({altitude:0,azimuth:0}).y,-1);
  const p=project({altitude:90,azimuth:null});
  assert.equal(Math.hypot(p.x,p.y),0);
});
test('all pattern stars exist and the winter view contains Orion and Polaris',()=>{
  for(const pattern of patterns) for(const name of pattern.split(' ')) assert.ok(targets.has(name),name);
  const stars=sky(config.locations[0],new Date('2026-12-21T05:30:00Z'));
  assert.ok(stars.some(p=>p.archive==='M42'&&p.x<0&&p.y>0));
  assert.ok(stars.some(p=>p.name==='Polaris'&&p.y<0));
  assert.ok(stars.every(p=>Math.hypot(p.x,p.y)<=1.00001&&Number.isFinite(p.mag)));
});

import {skyBands} from '../web/wheel-model.mjs';
import {visibility} from '../web/model.mjs';
import {highestDark} from '../web/plan.mjs';

test('the strip separates a set target, twilight and a dark crossing, including isolated samples',()=>{
  const points=[[-1,-20],[0,-18],[5,-20],[1,-17],[0,-19]].map(([altitude,sunAltitude])=>({altitude,sunAltitude}));
  assert.deepEqual(skyBands(points),[
    {state:'down',start:0,end:0},{state:'dark',start:1,end:2},
    {state:'bright',start:3,end:3},{state:'dark',start:4,end:4}
  ]);
});
test('all provinces and territories have usable presets and consistent darkness times',()=>{
  assert.equal(new Set(config.locations.map(p=>p.name.split(', ').pop())).size,13);
  for(const city of config.locations){
    new Intl.DateTimeFormat('en-CA',{timeZone:city.timeZone});
    const points=visibility({...city,...targets.get('Polaris'),date:new Date('2026-06-21T12:00Z')});
    assert.ok(points.every(p=>Math.abs(p.altitude-city.latitude)<1),city.name);
    assert.equal(skyBands(points).some(b=>b.state==='dark'),highestDark(points)>=0);
    if(city.name==='Iqaluit, NU')assert.equal(highestDark(points),-1);
  }
});
