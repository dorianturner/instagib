import {steer} from '../src/steer.js'
import {medals} from '../src/medals.js'
import assert from 'node:assert/strict'
for(const hz of [120,144,240]){
 for(const ground of [false,true]){
 const a={ground,v:{x:15.5,z:0},impulse:0}
 let i=0
 while(a.v.x> -15.49&&i<hz){steer(a,{x:-1,z:0},1/hz);i++}
 assert.ok(ground ? i/hz>=.22&&i/hz<.24 : i/hz>=.35&&i/hz<.37)
 console.log(ground?'Ground':'Air',hz,'Hz reversal in',Math.round(i*1000/hz),'ms')
 a.v.x=15.5
 steer(a,{x:0,z:1},1/hz)
 assert.ok(a.v.z>0&&a.v.x>0)
 a.v.x=0;a.v.z=0
 for(let j=0;j<hz;j++)steer(a,{x:0,z:1},1/hz)
 assert.equal(a.v.z,15.5)
 // A short key release followed by 80 ms of opposite input cannot flip direction.
 steer(a,{x:0,z:0},1/hz)
 for(let j=0;j<Math.round(.08*hz);j++)steer(a,{x:0,z:-1},1/hz)
 assert.ok(a.v.z>0&&a.v.z<15.5)
}
}
assert.deepEqual(medals({air:true,flying:true,head:true,distance:36}),['Headshot','Dogfight','Longshot','Midair'])
assert.deepEqual(medals({streak:1,distance:10}),[])
assert.deepEqual(medals({broken:5,low:true,streak:2}),['Kingslayer','Crotch Shot','Bloodlust'])
assert.deepEqual(medals({streak:10}),['Godlike'])
