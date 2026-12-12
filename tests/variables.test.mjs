import test from 'node:test';
import assert from 'node:assert/strict';
import {track,night,windows,matches,evening,nearby} from '../web/variable-model.mjs';
import {equatorialToHorizontal} from '../web/model.mjs';

test('the fast all-sky altitude pass agrees with the independent single-object calculator',()=>{
  const site={latitude:-33.87,longitude:151.2,timeZone:'Australia/Sydney'};
  const frames=night(site,'2026-08-11');
  const star={name:'Another target',ra:234.565,dec:-23.19};
  const t=track(star,frames);
  assert.equal(frames.length,145);
  for (let i=0;i<145;i++) {
    const h=equatorialToHorizontal({...site,ra:star.ra/15,dec:star.dec,date:frames[i].date});
    assert.ok(Math.abs(h.altitude-t.heights[i])<1e-9);
  }
});
test('visibility uses both limits, with no false connecting intervals or false dark times',()=>{
  const f=[-18,-20,-15,-20,-22,-23].map(sun=>({sun}));
  const run=windows([20,30,65,45,19,29],f,20,-18);
  assert.deepEqual(run.runs,[[0,1],[3,3],[5,5]]);
  assert.equal(run.length,10);
  assert.equal(run.best,3);
  const polar=night({latitude:68,longitude:0,timeZone:'UTC'},'2026-06-21');
  assert.equal(windows(polar.map(()=>70),polar,0,-6).best,-1);
});
test('filtered comparisons respect the V band and match IAU names only within 2.5 arcseconds',()=>{
  const s={name:'A1',ra:359.9999,dec:2.1,type:'X',constellation:'Ori',sections:['Other'],priority:true,faintBand:'R',faint:5};
  s.near=nearby(s,[['A2',0,2.1]]);
  assert.equal(s.near,'A2');
  assert.equal(nearby(s,[['B',0,2.102]]),'');
  assert.ok(matches(s,'a 2','Other',0,true));
  assert.ok(!matches(s,'ori','',6));
  assert.ok(matches({...s,faintBand:'V'},'Ori','',6));
});
test('tonight after midnight refers to the evening already under way',()=>{
  assert.equal(evening(new Date('2026-12-10T04:00:00Z'),'UTC'),'2026-12-09');
  assert.equal(evening(new Date('2026-12-10T10:00:00Z'),'UTC'),'2026-12-10');
});
