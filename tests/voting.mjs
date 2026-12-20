import assert from 'node:assert/strict'
import {once} from 'node:events'
import {WebSocket} from 'ws'
import server from '../api/duel.js'
import {winner,arenas} from '../src/arenas.js'
assert.equal(winner([0,2],()=>0),0)
assert.equal(winner([0,2],()=>.999),2)
assert.equal(winner([null,null],()=>.5),2)
assert.equal(winner([null,2]),2)
// Compress only the relay's round and vote clocks in this test process.
const delay=globalThis.setTimeout
globalThis.setTimeout=(f,ms,...args)=>delay(f,ms===3000?120:[121300,16000].includes(ms)?350:ms,...args)
server.listen(0,'127.0.0.1')
await once(server,'listening')
const host='127.0.0.1:'+server.address().port
for(let i=0;i<arenas.length;i++)assert.equal(winner([],()=>(i+.5)/arenas.length),i)
const peers=[0,1].map(()=>new WebSocket('ws://'+host+'/api/duel',{origin:'http://'+host}))
const send=(i,op,map)=>peers[i].send(JSON.stringify({op,map,version:5}))
const both=(op,complete=false)=>Promise.all(peers.map(s=>new Promise((resolve,reject)=>{
 const timer=delay(()=>reject(Error('Missing '+op)),2500)
 function read(data){
 const m=JSON.parse(data)
 if(m.op!==op||complete&&!m.votes.every(Number.isInteger))return
 s.off('message',read);clearTimeout(timer);resolve(m)
 }
 s.on('message',read)
})))
try{
 await Promise.all(peers.map(p=>once(p,'open')))
 let next=both('match')
 send(0,'join',2);send(1,'join',2)
 for(const votes of [[0,1],[3,3],[null,1],[null,null]]){
 const [x,y]=await next
 assert.equal(x.map,y.map)
 assert.equal(x.start,y.start)
 await both('end')
 const started=performance.now(),result=both('winner')
 const early=votes.every(Number.isInteger)&&both('ballot',true)
 send(0,'vote',999);send(0,'vote',x.map)
 votes.forEach((v,i)=>{if(v!==null)send(i,'vote',v)})
 if(votes.every(Number.isInteger)){
 // Both peers must see the shortened server deadline before resolution.
 const second=await early
 assert.equal(second[0].until,second[1].until)
 assert.ok(Math.abs(second[0].until-performance.now()-3000)<200)
 }
 const [a,b]=await result
 const elapsed=performance.now()-started
 assert.ok(votes.every(Number.isInteger)?elapsed>=100&&elapsed<330:elapsed>=320)
 assert.deepEqual(a,b);assert.notEqual(a.map,x.map)
 assert.deepEqual(a.votes,votes)
 if(votes.some(Number.isInteger))assert.ok(votes.includes(a.map))
 next=both('match')
 send(0,'ready');send(1,'ready')
 for(const m of await next)assert.equal(m.map,a.map)
 }
 await both('end')
 const msg=once(peers[0],'message')
 peers[1].close()
 assert.equal(JSON.parse((await msg)[0]).op,'departed')
 console.log('Vote, timeout, split, rematches and departure passed')
}finally{
 globalThis.setTimeout=delay
 peers.forEach(s=>s.terminate())
 server.close()
}
