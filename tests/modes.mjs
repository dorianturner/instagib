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
let rotations=0,shortDuel=false
globalThis.setTimeout=(fn,ms,...args)=>{
 if(ms>100000)timers.push(ms)
 if(ms>230000&&ms<=235000&&rotations++===0)ms=1550
 if(shortDuel&&ms===121300)ms=1500
 if(shortDuel&&ms===3000)ms=100
 return delay(fn,ms,...args)
}
const clients=[]
function player(mode,room=null){
 const events=[]
 const n=network(m=>events.push(m))
 clients.push(n)
 n.connect(0,mode,null,room)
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
 // Cosmetic choices reach the rival once. Malformed values are dropped.
 a.n.send({op:'look',look:[99,0]});a.n.send({op:'look',look:[2,1]});a.n.send({op:'look',look:[3,1]})
 await wait(()=>c.events.some(e=>e.op==='look'))
 await sleep(40)
 assert.deepEqual(c.events.filter(e=>e.op==='look').map(e=>e.look),[[2,1]])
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
 const waiting=player('any')
 await wait(()=>waiting.n.status==='Searching')
 for(const mode of ['duel','deathmatch']){
 const host=player(mode,{op:'host',mode,map:3})
 await wait(()=>host.events[0]?.op==='hosted')
 const code=host.events[0].code
 assert.match(code,/^[A-HJ-NP-Z2-9]{6}$/)
 const guest=player(null,{op:'enter',code})
 await wait(()=>guest.events[0]?.op==='paired')
 assert.equal(guest.events[0].mode,mode)
 const duplicate=player(null,{op:'enter',code})
 await wait(()=>duplicate.events[0]?.op==='invalid')
 host.n.send({op:'enterReady'})
 await sleep(50)
 assert.equal(host.n.live,false)
 guest.n.send({op:'enterReady'})
 await wait(()=>host.n.live&&guest.n.live)
 assert.equal(guest.events[1].map,3)
 assert.equal(host.events[2].mode,mode)
 assert.equal(waiting.n.live,false)
 host.n.close()
 await wait(()=>guest.events.at(-1).op==='cancelled')
 assert.equal(guest.n.seeking,false)
 }
 // An aging private room moves to fresh sockets between matches. Hold the
 // ping timers so the simulated clock jump cannot look like a dead link.
 const interval=globalThis.setInterval,clock=performance.now.bind(performance)
 globalThis.setInterval=()=>0
 const setClock=value=>Object.defineProperty(performance,'now',{value,configurable:true,writable:true})
 shortDuel=true
 try{
 const host=player('duel',{op:'host',mode:'duel',map:1})
 await wait(()=>host.events[0]?.op==='hosted')
 const guest=player(null,{op:'enter',code:host.events[0].code})
 await wait(()=>guest.events[0]?.op==='paired')
 const pair=[host,guest],saw=(op,n=1)=>wait(()=>pair.every(p=>p.events.filter(e=>e.op===op).length===n))
 for(const p of pair)p.n.send({op:'enterReady'})
 await saw('end')
 pair.forEach(p=>p.n.send({op:'vote',map:2}))
 await saw('winner')
 shortDuel=false
 const before=sockets
 setClock(()=>clock()+200000)
 for(const p of pair)p.n.send({op:'ready'})
 await saw('match',2)
 assert.equal(sockets,before+2)
 for(const p of pair){
 const last=p.events.at(-1)
 assert.equal(last.map,2);assert.equal(last.mode,'duel');assert.ok(p.n.live)
 assert.ok(!p.events.some(e=>['departed','cancelled'].includes(e.op)))
 }
 assert.notEqual(host.n.id,guest.n.id)
 assert.equal(waiting.n.live,false)
 // The new match must outlive the hand-off's own connection timer.
 await sleep(6300)
 assert.ok(pair.every(p=>p.n.live))
 host.n.close()
 await wait(()=>guest.events.at(-1).op==='cancelled')
 }finally{globalThis.setInterval=interval;setClock(clock);shortDuel=false}
 console.log('Private rematch on fresh sockets passed')
 const cancelled=player(null,{op:'host',mode:'duel'})
 await wait(()=>cancelled.events[0]?.op==='hosted')
 cancelled.n.close()
 await sleep(50)
 const stale=player(null,{op:'enter',code:cancelled.events[0].code})
 await wait(()=>stale.events[0]?.op==='invalid')
 console.log('Private room modes, ready gate, public isolation, duplicate codes and cancellation passed')
}finally{
 globalThis.setTimeout=delay
 for(const client of clients)client.close()
 server.close()
}
