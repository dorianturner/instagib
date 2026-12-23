// Pose packets carry the time they were simulated. Arrival times are only
// used to size the interpolation buffer, never to space the movement samples.
export function network(onEvent){
 let ws,timer,pingTimer,retry,deadline=0,offset=0,best=Infinity,next=0,epoch=0
 const ring=Array.from({length:48},()=>new Float32Array(9)),packet=new Float32Array(9)
 let count,play,frame,baseline,margin,goal,period,arrival,peak
 let coast=18,consistent=0
 let lastGap=0,lastStamp=0,cx=0,cy=0,cz=0
 const now=()=>performance.now()
 const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
 function resetBuffer(){
 consistent=0;coast=18
 lastGap=lastStamp=cx=cy=cz=0
 count=0;play=null;frame=0;baseline=Infinity;goal=margin=20
 period=1000/60;arrival=peak=0
 net.jitter=20;net.gaps=net.coast=net.received=0
 }
 function push(data,time){
 const v=new Float32Array(data),stamp=v[0],prev=count?ring[(count-1)%ring.length][0]:-Infinity
 if(!Number.isFinite(stamp)||stamp<=prev)return
 // After a suspended tab or a very long outage, stale samples have no value.
 if(count&&stamp-prev>1200)resetBuffer()
 const transit=time-stamp
 if(count){
 const interval=stamp-prev
 const last=ring[(count-1)%ring.length]
 // Coast farther only after several consecutive samples agree with velocity.
 const dt=interval/1000
 let err=0
 for(let i=1;i<=3;i++){
 const dv=v[i+3]-last[i+3],dx=v[i]-last[i]-last[i+3]*dt
 err+=dv*dv+dx*dx*400
 }
 consistent=err<1&&interval<50?Math.min(5,consistent+1):0
 period+=.09*(clamp(interval,8,66)-period)
 // Include gaps on the sender as well as network jitter. A packet released
 // at the end of a TCP stall can have low transit but a large arrival gap.
 const wait=time-arrival
 baseline=Math.min(baseline+interval*.003,transit)
 peak=Math.max(peak*Math.exp(-interval/1550),clamp(Math.max(transit-baseline,wait-period),0,100))
 // Buffer about one pose on clean links. Large TCP stalls get
 // additional headroom beyond the normal jitter allowance.
 goal=clamp(period*.91+2+peak*.69+Math.max(0,peak-65)*.84,14,116)
 if(wait>55)net.gaps++
 }else baseline=transit
 arrival=time;net.received++
 ring[count++%ring.length].set(v)
 }
 // Monotone cubic interpolation. Limit slopes at impacts and direction changes.
 function axis(a,b,k,u,sec,extra){
 const delta=b[k]-a[k]
 if(!sec)return b[k]+b[k+3]*extra
 const slope=delta/sec
 if(!slope)return a[k]
 const l=clamp(a[k+3]/slope,0,2),r=clamp(b[k+3]/slope,0,2)
 return a[k]+delta*(u+u*(1-u)*((1-u)*(l-1)-u*(r-1)))
 }
 let transfer=null
 function send(msg){
 if(transfer&&['shot','spawn','chat'].includes(msg.op)){
 if(transfer.pending.length<40)transfer.pending.push(msg)
 return
 }
 if(ws?.readyState===1)ws.send(JSON.stringify(msg))
 }
 function close(){
 transfer=null
 clearTimeout(timer);clearTimeout(retry);clearInterval(pingTimer)
 const old=ws;ws=null;old?.close()
 resetBuffer();net.ballot=false;net.live=false;net.status='';net.seeking=false
 }
 function connect(preferred,mode='duel',carry=null,room=null){
 if(!carry){close();net.seeking=true}
 else{
 clearTimeout(timer);clearInterval(pingTimer)
 const old=ws;ws=null;old?.close()
 transfer=carry
 }
 net.status='Connecting';best=Infinity;net.rtt=0
 const url=globalThis.BOLT_RELAY||(location.protocol==='file:'?'ws://127.0.0.1:8766/duel':(location.protocol==='https:'?'wss://':'ws://')+location.host+(globalThis.BOLT_STANDALONE?'/duel':'/api/duel'))
 let socket
 function lost(){
 if(socket!==ws)return
 if(transfer&&now()<transfer.until){
 clearTimeout(timer);clearInterval(pingTimer)
 ws=null;socket?.close()
 retry=setTimeout(()=>connect(preferred,mode,transfer,room),150+Math.random()*150)
 return
 }
 if(net.ballot){close();onEvent({op:'departed'});return}
 if(room){close();onEvent({op:'cancelled'});return}
 const live=net.live
 close();net.seeking=true;net.status='Retrying'
 if(live)onEvent({op:'left'})
 retry=setTimeout(()=>connect(preferred,mode),2000)
 }
 try{socket=ws=new WebSocket(url)}catch{socket=ws;lost();return}
 socket.binaryType='arraybuffer'
 socket.onclose=lost
 socket.onerror=()=>{}
 timer=setTimeout(lost,6000)
 socket.onopen=()=>{
 if(socket!==ws)return
 deadline=now()+9000
 send({op:'ping',at:now()})
 pingTimer=setInterval(()=>{
 if(now()>deadline)return lost()
 send({op:'ping',at:now()})
 },1200)
 }
 socket.onmessage=e=>{
 if(socket!==ws)return
 const time=now()
 deadline=time+9000
 if(typeof e.data!=='string'){
 if(net.live&&e.data.byteLength===36)push(e.data,time)
 return
 }
 const m=JSON.parse(e.data)
 if(m.op==='pong'){
 const first=best===Infinity,ms=time-m.at
 net.rtt=first?Math.round(ms):Math.round(net.rtt*.8+ms*.2)
 if(ms<best){best=ms;offset=m.t+ms/2-time}
 if(first){
 if(transfer)send({op:'resume',id:net.id,state:transfer.state})
 else{clearTimeout(timer);send(room||{op:'join',version:5,map:preferred,mode})}
 }
 return
 }
 if(Number.isFinite(m.until))m.until-=offset
 if(m.op==='transfer'&&(m.next?net.ballot:net.live)&&!transfer){
 connect(preferred,mode,{state:m,pending:[],until:time+8000},room)
 return
 }
 if(m.op==='resumed'&&transfer){
 clearTimeout(timer)
 net.start=m.start;epoch=m.start-offset;net.status='Deathmatch'
 const pending=transfer.pending;transfer=null
 for(const msg of pending)send(msg)
 return
 }
 if(m.op==='invalid'||m.op==='cancelled'){close();onEvent(m);return}
 if(m.op==='queue'){net.status='Searching';return}
 if(m.op==='match'){
 clearTimeout(timer);transfer=null
 net.seeking=false;net.ballot=false;net.live=true;net.status=m.mode==='deathmatch'?'Deathmatch':'Duel';net.id=m.id;net.start=m.start;epoch=m.start-offset;next=0;resetBuffer()
 }
 if(m.op==='spawn'&&m.id!==net.id)resetBuffer()
 if(m.op==='end'){net.live=false;net.ballot=true;net.status='Waiting for rival';onEvent(m);return}
 if(m.op==='departed'){close();onEvent(m);return}
 if(m.op==='left'){lost();return}
 onEvent(m)
 }
 }
 function sync(me,rival,yaw,time=now()){
 const elapsed=time-epoch
 if(!net.live||transfer||elapsed<0)return
 // Flush a discontinuity early, without adding a second packet in the same frame.
 const impulse=!me.dead&&(me.v.y-packet[5]>9||me.ground&&!packet[8]||
 (me.v.x-packet[4])**2+(me.v.z-packet[6])**2>144)
 if(!me.dead&&(time>=next-1||impulse&&time>=next-9)&&ws?.readyState===1&&ws.bufferedAmount<72){
 packet[0]=elapsed
 me.p.toArray(packet,1);me.v.toArray(packet,4)
 packet[7]=yaw%(Math.PI*2);packet[8]=me.ground?1:0
 ws.send(packet.buffer)
 // Keep phase across refresh rates but never send catch-up bursts.
 next=(next&&time>=next-1&&time-next<1000/60?next:time)+1000/60
 }
 if(!count||rival.dead)return
 const step=Math.max(0,time-frame)
 frame=time
 const newest=ring[(count-1)%ring.length]
 margin+=(goal-margin)*(1-Math.exp(-step/(goal>margin?125:1000)))
 net.jitter=Math.round(margin)
 const target=time-baseline-margin
 // Never rewind, including when the route gets slower or the tab resumes.
 if(play===null||step>400){play=target;cx=cy=cz=lastGap=0}
 else{
 const error=target-(play+step)
 const rate=1+clamp(error*.0026,-.12,.14)
 play+=step*rate
 }
 let a=newest,b=newest
 for(let i=count-2;i>=Math.max(0,count-ring.length)&&a[0]>play;i--){b=a;a=ring[i%ring.length]}
 const span=b[0]-a[0],u=clamp((play-a[0])/(span||1),0,1)
 const gap=Math.max(0,play-newest[0])
 const horizon=18+consistent*6
 const extra=(Math.min(gap,horizon)+22*(1-Math.exp(-Math.max(0,gap-horizon)/22)))/1000
 const x=axis(a,b,1,u,span*.001,extra),y=axis(a,b,2,u,span*.001,extra),z=axis(a,b,3,u,span*.001,extra)
 if(lastGap>4&&newest[0]!==lastStamp&&step<90){
 // Continue along the PREVIOUS velocity, not a new boost or reversal.
 const dt=step*.001*Math.exp(-Math.max(0,lastGap-coast)/22)
 cx=rival.p.x+rival.v.x*dt-x;cy=rival.p.y+rival.v.y*dt-y;cz=rival.p.z+rival.v.z*dt-z
 }
 const distance=cx||cy||cz?Math.hypot(cx,cy,cz):0
 if(distance>.0001){
 const fall=Math.max(0,1-Math.min(1-Math.exp(-step/43),step*.012/distance))
 cx*=fall;cy*=fall;cz*=fall
 }else cx=cy=cz=0
 rival.p.set(x+cx,Math.max(0,y+cy),z+cz)
 rival.v.set(b[4],b[5],b[6])
 coast=horizon;lastGap=gap;lastStamp=newest[0];net.coast=Math.round(gap)
 const delta=b[7]-a[7],angle=a[7]+Math.atan2(Math.sin(delta),Math.cos(delta))*u
 rival.forward.set(-Math.sin(angle),0,-Math.cos(angle));rival.ground=!!b[8]
 }
 const net={connect,close,send,sync,live:false,seeking:false,status:'',rtt:0,jitter:0,elapsed:()=>now()-epoch}
 return net
}

