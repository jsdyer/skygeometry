import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {describe,shell,polar,matchStars} from '../web/light-model.mjs';
const now=Date.UTC(2026,11,13);
const db=JSON.parse(readFileSync('web/data/nearby.json','utf8'));
const stars=db.stars.map(r=>describe(r,now));
test('HYG identifiers, licence and J2000 units',()=>{
  assert.match(db.licence,/by-sa\/4.0/);
  assert.equal(new Set(stars.map(s=>s.id)).size,stars.length);
  assert.ok(stars.every(s=>s.pc>0&&s.pc<=50&&s.ra>=0&&s.ra<24&&Math.abs(s.dec)<=90));
  const proxima=stars[0];
  assert.equal(proxima.proper,'Proxima Centauri');
  assert.equal(proxima.ly.toFixed(2),'4.23');
  assert.equal(proxima.left,2022);
  assert.equal(matchStars(stars,2022,now,'rises',49).hits.some(x=>x.id===proxima.id),false);
});
test('whole calendar year, known brightness filters and no-match fallback',()=>{
  const {near,far}=shell(1986,now);
  const {hits,exact}=matchStars(stars,1986,now,'all',49);
  assert.ok(exact>0 && hits.every(s=>s.ly>near&&s.ly<=far));
  assert.ok(hits.every((s,i)=>!i||s.mag>=hits[i-1].mag));
  const result=matchStars(stars,2026,now,'all',49);
  assert.equal(result.exact,0);
  assert.equal(result.hits[0].id,stars[0].id);
  assert.ok(matchStars(stars,1986,now,'bright',49).hits.every(s=>s.mag<=6));
  assert.ok(Math.abs(polar({ly:10,ra:6},2)[0]-20)<.00001);
});
