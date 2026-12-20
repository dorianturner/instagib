// Pose packets carry the time they were simulated. Arrival times are only
// used to size the interpolation buffer, never to space the movement samples.
export function network(onEvent){
 let ws,timer,pingTimer,retry,deadline=0,offset=0,best=Infinity,next=0,epoch=0
 const ring=Array.from({length:48},()=>new Float32Array(9)),packet=new Float32Array(9)
 let count,play,frame,baseline,margin,goal,bin,maxLate,period,packets
 let lastGap=0,lastStamp=0,cx=0,cy=0,cz=0
 const now=()=>performance.now()
 function resetBuffer(){
 lastGap=lastStamp=cx=cy=cz=0
 count=0;play=null;frame=0;baseline=Infinity;goal=margin=32
 bin=0;maxLate=0;period=1000/60;packets=0
 }
 function push(data,time){
 const v=new Float32Array(data),stamp=v[0],prev=count?ring[(count-1)%ring.length][0]:-Infinity
 if(!Number.isFinite(stamp)||stamp<=prev)return
 if(stamp-prev>600)resetBuffer()
 if(count)period+=.08*(Math.min(55,stamp-prev)-period)
 ring[count++%ring.length].set(v)
 const transit=time-stamp
 // Slowly age out the minimum so changes in routing cannot rewind playback.
 baseline=Math.min(baseline+.015,transit)
 const late=transit-baseline
 maxLate=Math.max(maxLate,late)
 if(++packets>=12){
 const target=Math.min(78,Math.max(25,period*1.32+maxLate+4))
 goal=target>goal?target:goal+(target-goal)*.125
 maxLate=packets=0
 }
 if(time-bin>500){net.jitter=Math.round(margin);bin=time}
 }
 function send(msg){if(ws?.readyState===1)ws.send(JSON.stringify(msg))}
 function close(){
 clearTimeout(timer);clearTimeout(retry);clearInterval(pingTimer)
 const old=ws;ws=null;old?.close()
 resetBuffer();net.live=false;net.status='';net.seeking=false
 }
 function connect(){
 close()
 net.seeking=true;net.status='Connecting';best=Infinity;net.rtt=0
 const url=globalThis.VESPER_RELAY||(location.protocol==='file:'?'ws://127.0.0.1:8766/duel':(location.protocol==='https:'?'wss://':'ws://')+location.host+(globalThis.VESPER_STANDALONE?'/duel':'/api/duel'))
 let socket
 function lost(){
 if(socket!==ws)return
 const live=net.live
 close();net.seeking=true;net.status='Retrying'
 if(live)onEvent({op:'left'})
 retry=setTimeout(connect,2000)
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
 if(first){clearTimeout(timer);send({op:'join',version:2})}
 return
 }
 if(m.op==='queue'){net.status='Searching';return}
 if(m.op==='match'){
 net.live=true;net.status='Duel';net.id=m.id;net.start=m.start;epoch=m.start-offset;next=0;resetBuffer()
 }
 if(m.op==='spawn'&&m.id!==net.id)resetBuffer()
 if(m.op==='end'){close();onEvent(m);return}
 if(m.op==='left'){lost();return}
 onEvent(m)
 }
 }
 function sync(me,rival,yaw){
 const time=now(),elapsed=time-epoch
 if(!net.live||elapsed<0)return
 if(!me.dead&&time>=next&&ws?.readyState===1&&ws.bufferedAmount<108){
 packet[0]=elapsed
 me.p.toArray(packet,1);me.v.toArray(packet,4)
 packet[7]=yaw%(Math.PI*2);packet[8]=me.ground?1:0
 ws.send(packet.buffer);next=next&&time-next<17?next+1000/60:time+1000/60
 }
 if(!count||rival.dead)return
 const step=time-frame
 frame=time
 const newest=ring[(count-1)%ring.length]
 margin+=Math.min(1,step*.006)*(goal-margin)
 const target=time-baseline-margin
 // Adjust rate instead of seeking on changes to the buffer or measured RTT.
 if(play===null||step>400||target-play>450)play=target
 else {
 const error=target-(play+step)
 const rate=1+Math.max(-.09,Math.min(.12,error*.0028))
 play+=step*rate
 }
 let a=newest,b=newest
 for(let i=count-2;i>=Math.max(0,count-ring.length)&&a[0]>play;i--){b=a;a=ring[i%ring.length]}
 const u=Math.max(0,Math.min(1,(play-a[0])/(b[0]-a[0]||1)))
 // Brief gaps coast at the last velocity, then brake smoothly. Never run away.
 const gap=Math.max(0,play-newest[0])
 const extra=(Math.min(gap,24)+20*(1-Math.exp(-Math.max(0,gap-24)/20)))/1000
 rival.v.set(b[4],b[5],b[6])
 const x=a[1]+(b[1]-a[1])*u+b[4]*extra,y=a[2]+(b[2]-a[2])*u+b[5]*extra,z=a[3]+(b[3]-a[3])*u+b[6]*extra
 // Blend the error after a burst only. Ordinary reversals stay responsive.
 if(lastGap>15&&newest[0]!==lastStamp&&step<70){
 const decay=Math.min(1,step/1000)
 cx=rival.p.x+rival.v.x*decay-x;cy=rival.p.y+rival.v.y*decay-y;cz=rival.p.z+rival.v.z*decay-z
 if(cx*cx+cy*cy+cz*cz>16)cx=cy=cz=0
 }
 const fall=Math.exp(-step/30)
 cx*=fall;cy*=fall;cz*=fall
 rival.p.set(x+cx,y+cy,z+cz)
 lastGap=gap;lastStamp=newest[0]
 rival.p.y=Math.max(0,rival.p.y)
 const delta=b[7]-a[7],angle=a[7]+Math.atan2(Math.sin(delta),Math.cos(delta))*u
 rival.forward.set(-Math.sin(angle),0,-Math.cos(angle));rival.ground=!!b[8]
 }
 const net={connect,close,send,sync,live:false,seeking:false,status:'',rtt:0,jitter:0,elapsed:()=>now()-epoch}
 return net
}

