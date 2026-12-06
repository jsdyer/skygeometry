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
