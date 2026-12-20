import {steer} from '../src/steer.js'
import {medal,title} from '../src/medals.js'
import assert from 'node:assert/strict'
for(const hz of [120,144,240]){
 const a={v:{x:15.5,z:0},impulse:0}
 let i=0
 while(a.v.x> -15.49&&i<hz){steer(a,{x:-1,z:0},1/hz);i++}
 assert.ok(i/hz>=.29&&i/hz<.31)
 console.log(hz,'Hz reversal in',Math.round(i*1000/hz),'ms')
 a.v.x=15.5
 steer(a,{x:0,z:1},1/hz)
 assert.ok(a.v.z>0&&a.v.x>0)
 a.v.x=0;a.v.z=0
 for(let j=0;j<hz;j++)steer(a,{x:0,z:1},1/hz)
 assert.equal(a.v.z,15.5)
}
assert.equal(medal({air:true,flying:true,head:true}).name,'Ascension')
assert.equal(medal({air:true,head:true}).name,'Divine Intervention')
assert.equal(medal({head:true,heads:3}).name,'The Inquisitor')
assert.equal(medal({broken:5}).name,'Kingslayer')
assert.equal(title(10),'Godlike')
