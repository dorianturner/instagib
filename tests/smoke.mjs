import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {WebSocket} from 'ws'
import server from '../api/duel.js'
const html=await readFile('dist/index.html','utf8')
const config=JSON.parse(html.split('Object.assign(window,')[1].split(')</script>')[0])
assert.deepEqual(Object.keys(config.musicURLs).sort(),['brightday','confess','delfino','gravity','proceed','rightnow','somuch','still','voyager','you'])
for(const name of ['death','normal','head','longbow','heavy','flyby'])assert.ok(config.samples[name])
for(const name of ['crossbow','creak_1','draft','rain','stream','furnace','drip'])assert.equal(config.samples[name],undefined)
assert.equal(config.samples.flyby,await readFile('audio/flyby.mp3','base64'))
for(const k of ['metal_latch','metal_click','metal_press','metal_strike','rumble','splash','thunder','mail'])assert.ok(config.samples[k])
assert.equal(config.samples.revive,await readFile('audio/revive.mp3','base64'))
assert.equal(config.samples.death,await readFile('audio/death.mp3','base64'))
server.listen(0,'127.0.0.1')
await once(server,'listening')
const host='127.0.0.1:'+server.address().port
const connect=()=>new WebSocket('ws://'+host+'/api/duel',{origin:'http://'+host})
const join=s=>s.send(JSON.stringify({op:'join',version:2}))
async function message(s){const [data]=await once(s,'message',{signal:AbortSignal.timeout(4000)});return JSON.parse(data)}
let a,b
try{
 a=connect();await once(a,'open');join(a)
 assert.equal((await message(a)).op,'queue')
 b=connect();await once(b,'open')
 const matches=Promise.all([message(a),message(b)])
 join(b)
 const [x,y]=await matches
 assert.equal(x.op,'match');assert.equal(y.op,'match')
 assert.notEqual(x.id,y.id);assert.equal(x.start,y.start)
 const echo=Promise.all([message(a),message(b)])
 a.send(JSON.stringify({op:'chat',id:y.id,text:'  Good shot!  '}))
 for(const m of await echo)assert.deepEqual(m,{op:'chat',id:x.id,text:'Good shot!'})
 // Relay a real run past the history ring wrap, then confirm a hit.
 await new Promise(resolve=>setTimeout(resolve,1350))
 const packets=Array.from({length:55},(_,i)=>new Float32Array([i*6,i*.09,0,22,15,0,0,0,1]))
 for(const packet of packets){
 const forwarded=once(b,'message',{signal:AbortSignal.timeout(1500)})
 a.send(packet)
 const [data,binary]=await forwarded
 assert.ok(binary);assert.deepEqual(data,Buffer.from(packet.buffer))
 }
 const shots=Promise.all([message(a),message(b)])
 // No shield break on a rejected stale duplicate.
 a.send(packets[0])
 a.send(JSON.stringify({op:'shot',seq:1,stamp:340,from:[4.86,1,22],point:[0,1,-22],hit:1}))
 for(const m of await shots){assert.equal(m.op,'shot');assert.ok(m.shield);assert.equal(m.hit,0)}
 await new Promise(resolve=>setTimeout(resolve,740))
 const returnShots=Promise.all([message(a),message(b)])
 b.send(JSON.stringify({op:'shot',seq:2,from:[0,1,-22],point:[4.86,1,22],hit:1}))
 for(const m of await returnShots)assert.equal(m.hit,1)
 const left=message(a);b.close();assert.equal((await left).op,'left')
 // A scaled client must not join a legacy room.
 a.close()
 a=connect();await once(a,'open')
 a.send(JSON.stringify({op:'join',version:5,map:3}))
 assert.equal((await message(a)).op,'queue')
 b=connect();await once(b,'open')
 const scaled=Promise.all([message(a),message(b)])
 b.send(JSON.stringify({op:'join',version:5,map:3}))
 for(const match of await scaled)assert.equal(match.map,3)
 await new Promise(resolve=>setTimeout(resolve,1350))
 const packet=new Float32Array([10,-42,0,-4.2,0,0,0,0,1])
 const receive=once(b,'message',{signal:AbortSignal.timeout(1500)})
 a.send(packet)
 assert.deepEqual((await receive)[0],Buffer.from(packet.buffer))
 console.log('Audio manifest and WebSocket pairing passed')
}finally{a?.terminate();b?.terminate();server.close()}
