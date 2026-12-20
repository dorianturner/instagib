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
 server=Math.max(server+.01,t+30+j+(delay&&i%61===13?75:0))
 arrival=Math.max(arrival+.01,server+30-j*.66+(delay&&i%97===21?64:0))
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
 console.log(file,delay?'bursts':'stable',{backs,stalls,p95SpeedError:pct(errors,.95),peakSpeedError:pct(errors,.99999),medianDelay:pct(lags,.5)})
}
for(let file of process.argv.slice(2))for(let d of [false,true])run(file,!file.includes('old12'),d)

