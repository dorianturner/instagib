import assert from 'node:assert/strict'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {WebSocket} from 'ws'
import server from '../api/duel.js'
const html=await readFile('dist/index.html','utf8')
const config=JSON.parse(html.split('Object.assign(window,')[1].split(')</script>')[0])
assert.deepEqual(Object.keys(config.musicURLs).sort(),['gravity','white','you'])
for(const name of ['death','normal','head','longbow','heavy','flyby'])assert.ok(config.samples[name])
for(const name of ['crossbow','metal_latch','creak_1','metal_click'])assert.equal(config.samples[name],undefined)
assert.equal(config.samples.flyby,await readFile('audio/flyby.mp3','base64'))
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
 const left=message(a);b.close();assert.equal((await left).op,'left')
 console.log('Audio manifest and WebSocket pairing passed')
}finally{a?.terminate();b?.terminate();server.close()}
