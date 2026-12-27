import test from 'node:test'
import assert from 'node:assert/strict'
import * as m from '../web/model.mjs'

test('distance conversion preserves missing values',()=>{
 assert.equal(m.roundTrip(null),null)
 assert.equal(m.roundTrip(1.3).toFixed(1),'8.5')
 assert.equal(m.roundTrip(100),652.312)
})
test('MJD epoch and labels',()=>{
 assert.equal(m.day('40587'),'1970-01-01')
 assert.equal(m.norm('hip 999999'),'hip999999')
 assert.equal(m.degrees('-00:30:00'),-.5)
})

test('range boundaries retain every group exactly once',()=>{
 const rows=[[1,1300],[2,1301],[3,1302]]
 assert.deepEqual(m.histogram(rows,2).map(b=>b.rows.length),[1,2])
 assert.equal(m.histogram([[0,1401]])[0].rows.length,1)
 assert.deepEqual(m.histogram([]),[])
})
test('nearest available target follows coordinates',()=>{
 assert.equal(m.nearest([{x:0,y:0},{x:1,y:4}],1,3).y,4)
})
