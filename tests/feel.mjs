import {steer} from '../src/steer.js'
import {medals} from '../src/medals.js'
import assert from 'node:assert/strict'
for(const hz of [120,144,240]){
 for(const ground of [false,true]){
 const a={ground,v:{x:16.275,z:0},impulse:0}
 let i=0
 while(a.v.x> -16.26&&i<hz){steer(a,{x:-1,z:0},1/hz);i++}
 assert.ok(ground ? i/hz>=.289&&i/hz<.30 : i/hz>=.469&&i/hz<.48)
 console.log(ground?'Ground':'Air',hz,'Hz reversal in',Math.round(i*1000/hz),'ms')
 a.v.x=16.275
 steer(a,{x:0,z:1},1/hz)
 assert.ok(a.v.z>0&&a.v.x>0)
 a.v.x=0;a.v.z=0
 for(let j=0;j<hz;j++)steer(a,{x:0,z:1},1/hz)
 assert.equal(a.v.z,16.275)
 // A short key release followed by 80 ms of opposite input cannot flip direction.
 steer(a,{x:0,z:0},1/hz)
 for(let j=0;j<Math.round(.08*hz);j++)steer(a,{x:0,z:-1},1/hz)
 assert.ok(a.v.z>0&&a.v.z<16.275)
}
}
assert.deepEqual(medals({distance:37.99}),[])
assert.deepEqual(medals({air:true,flying:true,head:true,distance:38}),['Headshot','Longshot'])
assert.deepEqual(medals({streak:1,distance:10}),[])
assert.deepEqual(medals({broken:5,low:true,streak:2}),['Crotchshot'])
assert.deepEqual(medals({streak:6,flick:true}),['Flickshot','Killstreak'])
