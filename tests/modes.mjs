import assert from 'node:assert/strict'
import {once} from 'node:events'
import {WebSocket} from 'ws'
import {killLimit} from '../src/modes.js'
assert.equal(killLimit('duel'),10)
assert.equal(killLimit('deathmatch'),20)
import server from '../api/duel.js'
import {network} from '../src/network.js'
import {arenas} from '../src/arenas.js'
import {setTimeout as sleep} from 'node:timers/promises'
process.env.VERCEL='1'
server.listen(0,'127.0.0.1')
await once(server,'listening')
const host='127.0.0.1:'+server.address().port
globalThis.BOLT_RELAY='ws://'+host+'/api/duel'
let sockets=0
globalThis.WebSocket=class extends WebSocket{
 constructor(url){super(url,{origin:'http://'+host});sockets++}
}
const delay=globalThis.setTimeout,timers=[]
let rotations=0
globalThis.setTimeout=(fn,ms,...args)=>{
 if(ms>100000)timers.push(ms)
 if(ms>230000&&ms<=235000&&rotations++===0)ms=1550
 return delay(fn,ms,...args)
}
const clients=[]
function player(mode){
 const events=[]
 const n=network(m=>events.push(m))
 clients.push(n)
 n.connect(0,mode)
 return {n,events}
}
async function wait(check){
 for(let i=0;i<400;i++){if(check())return;await sleep(10)}
 throw Error('Timed out: '+check)
}
try{
 const a=player('deathmatch')
 await wait(()=>a.n.status==='Searching')
 const b=player('duel')
 await wait(()=>b.n.status==='Searching')
 const c=player('any')
 await wait(()=>a.n.live&&c.n.live)
 assert.equal(a.events[0].mode,'deathmatch')
 assert.equal(b.n.live,false)
 const d=player('any')
 await wait(()=>b.n.live&&d.n.live)
 assert.equal(d.events[0].mode,'duel')
 assert.ok(timers.includes(601300)&&timers.includes(121300))
 await wait(()=>a.n.elapsed()>10)
 const [from,point]=arenas[0].starts
 c.n.send({op:'shot',from:point,point:from,hit:0})
 await wait(()=>a.events.length===2)
 a.n.send({op:'shot',from,point,hit:1})
 await wait(()=>a.events.length===3)
 assert.equal(a.events[2].hit,1)
 await wait(()=>sockets===6&&a.n.status==='Deathmatch'&&c.n.status==='Deathmatch')
 assert.ok(a.n.elapsed()>200&&a.n.elapsed()<2000)
 assert.equal(c.events.filter(e=>e.op==='match').length,1)
 await wait(()=>a.n.elapsed()>800)
 c.n.send({op:'spawn'})
 await wait(()=>a.events.some(e=>e.op==='spawn'))
 c.n.close()
 await wait(()=>a.events.some(e=>e.op==='left'))
 const e=player('any'),f=player('any')
 await wait(()=>e.n.live&&f.n.live)
 assert.ok(['duel','deathmatch'].includes(e.events[0].mode))
 assert.equal(e.events[0].mode,f.events[0].mode)
 console.log('Mode filtering, Any, both clocks and live socket rotation with respawn passed')
}finally{
 globalThis.setTimeout=delay
 for(const client of clients)client.close()
 server.close()
}
