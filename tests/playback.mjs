import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
function run(file,modern,delay){
 let now=0,socket
 class Socket{constructor(){socket=this;this.readyState=1;this.bufferedAmount=0}send(){}close(){}}
 const ctx={performance:{now:()=>now},WebSocket:Socket,location:{protocol:'file:'},setInterval(){},clearInterval(){},clearTimeout(){},setTimeout(){},Float32Array,console}
 vm.runInNewContext(fs.readFileSync(file,'utf8').replace('export function network','function network'),ctx)
 let net=ctx.network(()=>{})
 net.connect();socket.onopen()
 const message=m=>socket.onmessage({data:JSON.stringify(m)})
 message({op:'pong',at:-60,t:-30});message({op:'match',start:0,id:0})
 class Vec{set(x,y,z){Object.assign(this,{x,y,z});return this}addScaledVector(v,k){return this.set(this.x+v.x*k,this.y+v.y*k,this.z+v.z*k)}}
 let me={dead:1},foe={v:new Vec,p:new Vec,forward:new Vec}
 let packets=[],server=0,arrival=0
 for(let i=0;i<600;i++){
 let t=i*1000/60,j=delay?(7*Math.sin(i*.91)+6*Math.cos(i*1.213)):0
 server=Math.max(server+.01,t+30+j+(delay&&i%61===13?(delay===2?145:75):0))
 arrival=Math.max(arrival+.01,server+30-j*.66+(delay&&i%97===21?(delay===2?110:64):0))
 packets.push([arrival,new Float32Array([modern?t:server,t*.0155,0,0,15.5,0,0,0,1])])
 }
 let last=0,errors=[],lags=[],backs=0,stalls=0
 for(let i=0;i<1440;i++){
 now=i*1000/144
 while(packets[0]?.[0]<=now)socket.onmessage({data:packets.shift()[1].buffer})
 net.sync(me,foe,0)
 if(i>100){
 const dx=foe.p.x-last
 if(dx<-.001)backs++
 if(Math.abs(dx)<.0001)stalls++
 errors.push(Math.abs(dx*144-15.5));lags.push(now-foe.p.x/.0155)
 }
 last=foe.p.x
 }
 const pct=(a,p)=>+a.sort((a,b)=>a-b)[Math.floor(a.length*p)].toFixed(2)
 if(file==='src/network.js'){
 assert.equal(backs,0);assert.equal(stalls,0)
 assert.ok(pct(errors,.95)<[.2,1,12][Number(delay)])
 assert.ok(pct(lags,.5)<[86,130,155][Number(delay)])
 }
 console.log(file,['stable','bursts','severe'][Number(delay)],{backs,stalls,p95SpeedError:pct(errors,.95),peakSpeedError:pct(errors,.99999),medianDelay:pct(lags,.5)})
}
for(let file of process.argv.slice(2))for(let d of [0,1,2])run(file,!file.includes('old12'),d)


// A 75 Hz client used to skip valid send slots. Also exercise a pause,
// backpressure, a wall stop, a reversal, stale frames and a respawn.
function transitions(){
 let time=0,wire,sent=[]
 class Socket{
 constructor(){wire=this;this.readyState=1;this.bufferedAmount=0}
 send(data){if(typeof data!=='string')sent.push(new Float32Array(data)[0])}
 close(){}
 }
 const ctx={performance:{now:()=>time},WebSocket:Socket,location:{protocol:'file:'},setTimeout(){},setInterval(){},clearTimeout(){},clearInterval(){},Float32Array}
 vm.runInNewContext(fs.readFileSync('src/network.js','utf8').replace('export function network','function network'),ctx)
 const net=ctx.network(()=>{});net.connect();wire.onopen()
 const msg=m=>wire.onmessage({data:JSON.stringify(m)})
 msg({op:'pong',at:0,t:0});msg({op:'match',id:0,start:0})
 const vec=()=>({set(x,y,z){Object.assign(this,{x,y,z})},toArray(a,i){a.fill(0,i,i+3)}})
 const me={p:vec(),v:vec()},r={p:vec(),v:vec(),forward:vec()}
 const pose=(t,x,v=0)=>wire.onmessage({data:new Float32Array([t,x,0,0,v,0,0,0,1]).buffer})
 for(let i=0;i<150;i++){
 time=i*1000/75
 const x=Math.min(5,time*.015,Math.max(-5,5-(time-750)*.015))
 pose(time,x,x===5||x===-5?0:time<750?15:-15)
 pose(time-1,28)
 net.sync(me,r,0)
 assert.ok(Math.abs(r.p.x)<=5.001)
 }
 assert.ok(sent.length>=119&&sent.length<=121)
 // A boost between regular slots should leave on this frame.
 const prior=sent.length
 time=sent.at(-1)+10
 me.v={x:0,y:30,z:0,toArray(a,i){a.set([0,30,0],i)}}
 net.sync(me,r,0)
 assert.equal(sent.length,prior+1)
 net.sync(me,r,0)
 assert.equal(sent.length,prior+1)
 const count=sent.length
 wire.bufferedAmount=1000;time+=300;net.sync(me,r,0);assert.equal(sent.length,count)
 wire.bufferedAmount=0;time+=17;net.sync(me,r,0);assert.equal(sent.length,count+1)
 msg({op:'spawn',id:1});pose(time,23);net.sync(me,r,0);assert.equal(r.p.x,23)
 console.log('Cadence, reversal, wall stop, stale packets, congestion and respawn passed')
}
transitions()
