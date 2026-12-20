// Movement is local. The server stamps and relays 36-byte poses, arbitrates kills
// and runs the match clock. A short playout buffer absorbs packet timing variation.
export function network(onEvent){
 let ws,timer,pingTimer,retry,deadline=0,offset=0,best=Infinity,next=0,last=0,jitter=0
 const ring=Array.from({length:16},()=>new Float32Array(9)),packet=new Float32Array(9)
 let count=0
 const now=()=>performance.now()
 function send(msg){if(ws?.readyState===1)ws.send(JSON.stringify(msg))}
 function close(){
 clearTimeout(timer);clearTimeout(retry);clearInterval(pingTimer)
 const old=ws;ws=null;old?.close()
 count=0;net.live=false;net.status='';net.seeking=false
 }
 function connect(){
 close()
 net.seeking=true;net.status='Connecting';best=Infinity;net.rtt=0
 const url=location.protocol==='file:'?'ws://127.0.0.1:8765/duel':(location.protocol==='https:'?'wss://':'ws://')+location.host+new URL('duel',location.href).pathname
 let socket
 function lost(){
 if(socket!==ws)return
 const live=net.live
 close();net.seeking=true;net.status='Retrying'
 if(live)onEvent({op:'left'})
 retry=setTimeout(connect,2400)
 }
 try{socket=ws=new WebSocket(url)}catch{socket=ws;lost();return}
 socket.binaryType='arraybuffer'
 socket.onclose=lost
 socket.onerror=()=>{}
 timer=setTimeout(lost,4500)
 socket.onopen=()=>{
 if(socket!==ws)return
 deadline=now()+8000
 send({op:'ping',at:now()})
 pingTimer=setInterval(()=>{
 if(now()>deadline)return lost()
 send({op:'ping',at:now()})
 },1500)
 }
 socket.onmessage=e=>{
 if(socket!==ws)return
 const time=now()
 deadline=time+8000
 if(typeof e.data!=='string'){
 if(net.live&&e.data.byteLength===36){
 const a=ring[count%16];a.set(new Float32Array(e.data))
 if(count){const drift=Math.abs(time-last-(a[0]-ring[(count-1)%16][0]))
 jitter+=.09*(Math.min(50,drift)-jitter)}
 last=time;count++
 }
 return
 }
 const m=JSON.parse(e.data)
 if(m.op==='pong'){
 const first=best===Infinity,ms=time-m.at
 net.rtt=first?Math.round(ms):Math.round(net.rtt*.8+ms*.2)
 if(ms<best){best=ms;offset=m.t+ms/2-time}
 if(first){clearTimeout(timer);send({op:'join'})}
 return
 }
 if(m.op==='queue'){net.status='Searching';return}
 if(m.op==='match'){
 net.live=true;net.status='Duel';net.id=m.id;net.start=m.start;next=0;jitter=count=0
 }
 if(m.op==='spawn'&&m.id!==net.id)count=0
 if(m.op==='end'){close();onEvent(m);return}
 if(m.op==='left'){lost();return}
 onEvent(m)
 }
 }
 function sync(me,rival,yaw){
 const time=now(),elapsed=time+offset-net.start
 if(!net.live||elapsed<0)return
 if(!me.dead&&time>=next&&ws?.readyState===1&&ws.bufferedAmount<288){
 me.p.toArray(packet,1);me.v.toArray(packet,4)
 packet[7]=yaw%(Math.PI*2);packet[8]=me.ground?1:0
 ws.send(packet.buffer);next=next&&time-next<17?next+1000/60:time+1000/60
 }
 if(!count||rival.dead)return
 const newest=ring[(count-1)%16]
 const target=elapsed-Math.min(130,net.rtt*.5+24+1.7*jitter)
 let a=newest,b=newest
 for(let i=count-2;i>=Math.max(0,count-16)&&a[0]>target;i--){b=a;a=ring[i%16]}
 const u=Math.max(0,Math.min(1,(target-a[0])/(b[0]-a[0]||1)))
 const extra=Math.min(.036,Math.max(0,(target-newest[0])/1000))
 rival.v.set(b[4],b[5],b[6])
 rival.p.set(a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u,a[3]+(b[3]-a[3])*u).addScaledVector(rival.v,extra)
 const delta=b[7]-a[7],angle=a[7]+Math.atan2(Math.sin(delta),Math.cos(delta))*u
 rival.forward.set(-Math.sin(angle),0,-Math.cos(angle));rival.ground=!!b[8]
 }
 const net={connect,close,send,sync,live:false,seeking:false,status:'',rtt:0,elapsed:()=>now()+offset-net.start}
 return net
}

