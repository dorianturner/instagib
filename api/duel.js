import http from 'node:http'
import {WebSocketServer, WebSocket} from 'ws'
const now=()=>performance.now()
const server=http.createServer((req,res)=>{res.writeHead(426);res.end('WebSocket required')})
const hub=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false})
server.on('upgrade',(req,socket,head)=>{
 const origin=req.headers.origin
 const valid=['https://'+req.headers.host,'http://'+req.headers.host,process.env.GAME_ORIGIN].filter(Boolean)
 if(!valid.includes(origin)||hub.clients.size>=128)return socket.destroy()
 socket.setNoDelay?.(true)
 hub.handleUpgrade(req,socket,head,ws=>hub.emit('connection',ws))
})
let waiting=null
const send=(c,m)=>{if(c.ws.readyState===WebSocket.OPEN)c.ws.send(JSON.stringify(m))}
const both=(r,m)=>{for(const c of r.players)send(c,m)}
const vector=a=>Array.isArray(a)&&a.length===3&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<150)
function place(c,pos,time){
 c.dead=false;c.safe=time+2000;c.next=time;c.lastStamp=-1;c.lastFire=-Infinity;c.hist=Array.from({length:40},()=>({t:-Infinity,p:[0,0,0]}))
 c.hist[0]={t:time,p:pos};c.pos=pos;c.index=0;c.lastArrival=time
}
function finish(r,reason){
 if(r.over)return
 r.over=true;clearTimeout(r.timer)
 both(r,{op:reason,score:r.players.map(p=>p.kills)})
 for(const c of r.players){c.room=null;c.ws.close(1000)}
}
function join(c){
 if(c.room||waiting===c)return
 if(!waiting||waiting.ws.readyState!==1){waiting=c;send(c,{op:'queue'});return}
 const start=now()+1300,players=[waiting,c],r={players,start}
 waiting=null
 players.forEach((p,id)=>{
 p.room=r;p.id=id;p.kills=0
 place(p,[0,0,id?-22:22],start)
 send(p,{op:'match',id,start})
 })
 r.timer=setTimeout(()=>finish(r,'end'),121300)
}
function receive(c,data,binary){
 const t=now(),r=c.room
 if(t-c.window>=1000){c.window=t;c.packets=0}
 if(++c.packets>180)return c.ws.terminate()
 if(!binary){
 let m
 try{m=JSON.parse(data)}catch{return}
 if(m?.op==='ping'&&Number.isFinite(m.at))return send(c,{op:'pong',at:m.at,t})
 if(m?.op==='join'&&!c.room){c.modern=m.version===2;return join(c)}
 if(r&&m?.op==='chat'&&typeof m.text==='string'){
 if(t<(c.nextChat||0))return
 const text=m.text.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,140)
 if(text){c.nextChat=t+450;both(r,{op:'chat',id:c.id,text})}
 return
 }
 if(!r||t<r.start||t>=r.start+120000)return
 const foe=r.players[1-c.id]
 if(m?.op==='spawn'&&c.dead&&t>=c.revive){
 const positions=[[0,0,22],[0,0,-22],[18,5.6,0],[-18,5.6,0],[10,12.15,-4],[-10,12.15,4],[28,3.4,15],[-28,3.4,-15]]
 const pool=positions.filter(p=>Math.hypot(p[0]-foe.pos[0],p[2]-foe.pos[2])>15)
 place(c,pool[Math.floor(Math.random()*pool.length)],t)
 both(r,{op:'spawn',id:c.id,p:c.pos,t})
 return
 }
 if(c.dead||m?.op!=='shot'||!vector(m.from)||!vector(m.point))return
 const fired=c.modern&&Number.isFinite(m.stamp)&&Math.abs(m.stamp-(t-r.start))<600?m.stamp:t-r.start
 if(fired-c.lastFire<510||t<c.next-180)return
 if(Math.hypot(...m.from.map((v,i)=>v-c.pos[i]))>5)return
 c.safe=0;c.lastFire=fired;c.next=Math.max(t-65,c.next)+535
 // The shooter's rendered mesh supplies contact; check it against recent opponent motion.
 const plausible=foe.hist.some(h=>(t-h.t<360||h.p===foe.pos)&&Math.hypot(h.p[0]-m.point[0],h.p[2]-m.point[2])<1.36&&m.point[1]>h.p[1]-.72&&m.point[1]<h.p[1]+2.7)
 const hit=!foe.dead&&t>=foe.safe&&plausible&&[1,2,3].includes(m.hit)?m.hit:0
 if(hit){foe.dead=true;foe.revive=t+650;c.kills++}
 both(r,{op:'shot',id:c.id,seq:Number.isSafeInteger(m.seq)?m.seq:0,from:m.from,point:m.point,hit,shield:!!m.hit&&t<foe.safe,t})
 if(c.kills>=20)finish(r,'end')
 return
 }
 if(!r||data.length!==36||c.dead||t<r.start)return
 // Read the binary packet in place and reuse all 40 history slots.
 const x=data.readFloatLE(4),y=data.readFloatLE(8),z=data.readFloatLE(12)
 const vx=data.readFloatLE(16),vy=data.readFloatLE(20),vz=data.readFloatLE(24)
 if(!(Math.abs(x)<=36&&y>=-.1&&y<=26&&Math.abs(z)<=31&&vx*vx+vy*vy+vz*vz<=4225&&Math.abs(data.readFloatLE(28))<=7&&Number.isFinite(data.readFloatLE(32))))return
 const stamp=c.modern?data.readFloatLE(0):t-r.start
 if(!Number.isFinite(stamp)||stamp<0||stamp<=c.lastStamp||stamp>t-r.start+500)return
 const interval=c.lastStamp<0?t-c.lastArrival:Math.max(t-c.lastArrival,stamp-c.lastStamp)
 const dx=x-c.pos[0],dy=y-c.pos[1],dz=z-c.pos[2]
 if(dx*dx+dy*dy+dz*dz>(2.5+.042*interval)**2)return
 c.lastStamp=stamp;c.lastArrival=t
 c.index=(c.index+1)%c.hist.length
 const h=c.hist[c.index]
 h.t=t;c.pos=h.p;h.p[0]=x;h.p[1]=y;h.p[2]=z
 const other=r.players[1-c.id].ws
 if(other.readyState===1&&other.bufferedAmount<72){
 if(!c.modern||!r.players[1-c.id].modern)data.writeFloatLE(t-r.start,0)
 other.send(data,{binary:true,compress:false})
 }
}
hub.on('connection',ws=>{
 const c={ws,window:now(),packets:0}
 // Recycle waiting sockets while there is still time for an entire duel.
 const refresh=process.env.VERCEL?setTimeout(()=>{if(!c.room)ws.close(1012)},148000):null
 ws.alive=true;ws.on('pong',()=>ws.alive=true)
 ws.on('message',(data,binary)=>receive(c,data,binary))
 ws.on('error',()=>ws.terminate())
 ws.on('close',()=>{
 clearTimeout(refresh)
 if(waiting===c)waiting=null
 if(c.room)finish(c.room,'left')
 })
})
setInterval(()=>{for(const ws of hub.clients){
 if(!ws.alive||ws.bufferedAmount>32768)ws.terminate()
 else if(ws.readyState===1){ws.alive=false;ws.ping()}
}},4000).unref()
export default server
