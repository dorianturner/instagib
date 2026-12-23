import {arenas,original,width,spawnProtection,validMap,winner} from '../src/arenas.js'
import {seconds,killLimit} from '../src/modes.js'
import {randomUUID,randomInt} from 'node:crypto'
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
const queues=[[],[]],transfers=new Map()
const send=(c,m)=>{if(c.ws.readyState===WebSocket.OPEN)c.ws.send(JSON.stringify(m))}
const both=(r,m)=>{
 const json=JSON.stringify(m)
 for(const c of r.players)if(c.ws.readyState===WebSocket.OPEN)c.ws.send(json)
}
const vector=a=>Array.isArray(a)&&a.length===3&&a.every(n=>Number.isFinite(n)&&Math.abs(n)<150)
function place(c,pos,time){
 c.dead=false;c.safe=time+spawnProtection*1000;c.next=time;c.lastStamp=-1;c.lastFire=-Infinity
 if(c.hist)for(const h of c.hist)h.t=-Infinity
 else c.hist=Array.from({length:40},()=>({t:-Infinity,p:[0,0,0]}))
 // Keep spawn coordinates immutable when the history wraps.
 const first=c.hist[0]
 first.t=time
 first.p[0]=pos[0];first.p[1]=pos[1];first.p[2]=pos[2]
 c.pos=first.p;c.index=0;c.lastArrival=time
}
function release(r){
 clearTimeout(r.timer)
 both(r,{op:'departed'})
 for(const c of r.players){c.room=null;c.ws.close(1000)}
}
function resolve(r){
 clearTimeout(r.timer)
 r.map=winner(r.votes,Math.random,r.exclude)
 r.ready=[false,false]
 both(r,{op:'winner',map:r.map,votes:r.votes})
 r.timer=setTimeout(()=>release(r),20000)
}
function ballot(c,r,m){
 if(!r.ready){
 if(m?.op!=='vote'||!validMap(m.map)||m.map===r.exclude||r.votes[c.id]===m.map)return
 r.votes[c.id]=m.map
 // Never extend the original deadline or restart the clock on a changed vote.
 if(r.votes.every(validMap)&&r.until-now()>3000){
 clearTimeout(r.timer)
 r.until=now()+3000
 r.timer=setTimeout(()=>resolve(r),3000)
 }
 both(r,{op:'ballot',votes:r.votes,until:r.until})
 }else if(m?.op==='ready'){
 r.ready[c.id]=true
 if(!r.ready.every(Boolean))return
 clearTimeout(r.timer)
 if(process.env.VERCEL&&r.players.some(p=>now()-p.connected>160000))return renew(r)
 startRound(r.players,r.map,r.mode)
 }
}
function finish(r,reason){
 if(r.over)return
 r.over=true;clearTimeout(r.timer);clearTimeout(r.rotation)
 const voting=reason==='end'&&r.players.every(p=>p.canVote)
 if(voting)r.until=now()+16000
 both(r,{op:reason,score:r.players.map(p=>p.kills),until:r.until,exclude:r.exclude})
 if(voting){
 r.votes=[null,null]
 r.timer=setTimeout(()=>resolve(r),16000)
 }else for(const c of r.players){c.room=null;c.ws.close(1000)}
}
const rooms=new Map()
function privateRoom(c,m){
 c.pool=1;c.saints=c.modern=c.canVote=true
 if(m.op==='host'){
 const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
 let code
 do{code=Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')}while(rooms.has(code))
 c.code=code;c.mode=m.mode==='deathmatch'?'deathmatch':'duel'
 c.map=validMap(m.map)?m.map:winner([])
 rooms.set(code,c)
 send(c,{op:'hosted',code})
 return
 }
 const host=rooms.get(m.code)
 if(!host||host.ws.readyState!==1){send(c,{op:'invalid'});return c.ws.close(1000)}
 rooms.delete(m.code)
 const pair=[host,c]
 for(const p of pair){p.pair=pair;send(p,{op:'paired',mode:host.mode,map:host.map})}
}
function join(c){
 const queue=queues[c.pool]
 const index=queue.findIndex(p=>p.ws.readyState===1&&(p.mode===c.mode||p.mode==='any'||c.mode==='any'))
 if(index<0){queue.push(c);send(c,{op:'queue'});return}
 const players=[queue.splice(index,1)[0],c]
 const mode=players.find(p=>p.mode!=='any')?.mode??(Math.random()<.5?'duel':'deathmatch')
 const legacy=players.some(p=>!p.saints)
 startRound(players,players.every(p=>p.canVote)?winner(players.map(p=>p.preferred),Math.random,legacy?3:-1):0,mode)
}
function startRound(players,map,mode,checkpoint){
 const time=now(),elapsed=checkpoint?checkpoint.elapsed+Date.now()-checkpoint.at:-1300
 const start=time-elapsed,duration=seconds(mode)*1000
 const r={players,start,map,mode,duration,arena:(players[0].pool?arenas:original)[map],exclude:players.every(p=>p.saints)?map:3}
 players.forEach((p,id)=>{
 p.room=r;p.id=id;p.kills=0
 const state=checkpoint?.players[id]
 place(p,state?.pos??r.arena.starts[id],state?time:start)
 if(state){
 p.kills=state.kills;p.dead=state.dead
 for(const key of ['next','safe','revive'])p[key]=start+state[key]
 p.lastArrival=start+checkpoint.elapsed
 }
 send(p,{op:state?'resumed':'match',id,start,map,mode})
 })
 r.timer=setTimeout(()=>finish(r,'end'),duration-elapsed)
 // Leave headroom for voting and the next connection on a 300s host.
 if(process.env.VERCEL&&mode==='deathmatch'){
 const delay=Math.min(...players.map(p=>p.connected+235000-time))
 if(delay<duration-elapsed)r.rotation=setTimeout(()=>rotate(r),Math.max(1,delay))
 }
}
// Both peers must return the same short-lived checkpoint on fresh sockets.
// These sockets never enter the public matchmaking pool.
function rotate(r){
 if(r.over)return
 clearTimeout(r.timer);r.over=true
 const players=r.players.map(p=>({pos:p.pos,kills:p.kills,dead:p.dead,
 next:p.next-r.start,safe:p.safe-r.start,revive:(p.revive??r.start)-r.start}))
 both(r,{op:'transfer',key:randomUUID(),at:Date.now(),elapsed:now()-r.start,map:r.map,players})
 for(const p of r.players){p.room=null;p.ws.close(1000)}
}
// Start the next match on fresh sockets, keeping the same pair together.
function renew(r){
 if(r.players.some(p=>!p.pool))return release(r)
 both(r,{op:'transfer',next:true,key:randomUUID(),at:Date.now(),map:r.map,mode:r.mode})
 for(const p of r.players){p.room=null;p.ws.close(1000)}
}
function resume(c,id,s){
 if(![0,1].includes(id)||typeof s?.key!=='string'||s.key.length!==36||
 !validMap(s.map)||!Number.isFinite(s.at)||Math.abs(Date.now()-s.at)>10000||
 (s.next===true?!['duel','deathmatch'].includes(s.mode):!(Number.isFinite(s.elapsed)&&s.elapsed>=0&&s.elapsed<600000)||
 !Array.isArray(s.players)||s.players.length!==2||!s.players.every(p=>vector(p?.pos)&&
 Number.isInteger(p.kills)&&p.kills>=0&&p.kills<killLimit('deathmatch')&&typeof p.dead==='boolean'&&
 [p.next,p.safe,p.revive].every(Number.isFinite))))return c.ws.close(1008)
 c.pool=1;c.saints=c.canVote=c.modern=true;c.id=id
 const peer=transfers.get(s.key)
 if(!peer||peer.ws.readyState!==1){
 c.checkpoint=s;transfers.set(s.key,c)
 c.timeout=setTimeout(()=>c.ws.close(1012),2200)
 return
 }
 if(peer.id===id||JSON.stringify(s)!==JSON.stringify(peer.checkpoint))return c.ws.close(1008)
 clearTimeout(peer.timeout);transfers.delete(s.key);peer.checkpoint=null
 const pair=id?[peer,c]:[c,peer]
 if(s.next)startRound(pair,s.map,s.mode)
 else startRound(pair,s.map,'deathmatch',s)
}
function receive(c,data,binary){
 const t=now(),r=c.room
 if(t-c.window>=1000){c.window=t;c.packets=0}
 if(++c.packets>180)return c.ws.terminate()
 if(!binary){
 let m
 try{m=JSON.parse(data)}catch{return}
 if(m?.op==='ping'&&Number.isFinite(m.at))return send(c,{op:'pong',at:m.at,t})
 if(m?.op==='resume'&&c.pool===undefined)return resume(c,m.id,m.state)
 if(c.pool===undefined&&(m?.op==='host'||m?.op==='enter'))return privateRoom(c,m)
 if(c.pair&&m?.op==='enterReady'){
 c.entered=true
 const pair=c.pair
 if(pair.every(p=>p.entered&&p.ws.readyState===1)){
 for(const p of pair)p.pair=null
 startRound(pair,pair[0].map,pair[0].mode)
 }
 return
 }
 if(m?.op==='join'&&c.pool===undefined){
 c.pool=Number(m.version===5)
 c.mode=c.pool&&['any','deathmatch'].includes(m.mode)?m.mode:'duel'
 c.saints=c.pool===1||m.version===4;c.canVote=c.saints||m.version===3;c.modern=c.canVote||m.version===2;c.preferred=validMap(m.map)?m.map:null;return join(c)}
 if(r?.over)return ballot(c,r,m)
 if(r&&m?.op==='chat'&&typeof m.text==='string'){
 if(t<(c.nextChat||0))return
 const text=m.text.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,140)
 if(text){c.nextChat=t+450;both(r,{op:'chat',id:c.id,text})}
 return
 }
 // Cosmetics only. Relay each player's choice once per match.
 if(r&&m?.op==='look'){
 if(c.looked!==r&&Array.isArray(m.look)&&m.look.length===2&&m.look.every(n=>Number.isInteger(n)&&n>=0&&n<16)){
 c.looked=r;send(r.players[1-c.id],{op:'look',look:m.look})
 }
 return
 }
 if(!r||t<r.start||t>=r.start+r.duration)return
 const foe=r.players[1-c.id]
 if(m?.op==='spawn'&&c.dead&&t>=c.revive){
 const positions=[...r.arena.starts,...r.arena.spawns]
 const pool=positions.filter(p=>Math.hypot(p[0]-foe.pos[0],p[2]-foe.pos[2])>(c.pool?25:15))
 place(c,pool[Math.floor(Math.random()*pool.length)],t)
 both(r,{op:'spawn',id:c.id,p:c.pos,t})
 return
 }
 if(c.dead||m?.op!=='shot'||!vector(m.from)||!vector(m.point))return
 const fired=c.modern&&Number.isFinite(m.stamp)&&Math.abs(m.stamp-(t-r.start))<600?m.stamp:t-r.start
 if(fired-c.lastFire<510||t<c.next-180)return
 const ox=m.from[0]-c.pos[0],oy=m.from[1]-c.pos[1],oz=m.from[2]-c.pos[2]
 if(ox*ox+oy*oy+oz*oz>25)return
 c.safe=0;c.lastFire=fired;c.next=Math.max(t-65,c.next)+535
 // The shooter's rendered mesh supplies contact; check it against recent opponent motion.
 const plausible=m.hit&&!foe.dead&&t>=foe.safe&&foe.hist.some(h=>(t-h.t<360||h.p===foe.pos)&&(h.p[0]-m.point[0])**2+(h.p[2]-m.point[2])**2<1.36**2&&m.point[1]>h.p[1]-.72&&m.point[1]<h.p[1]+2.7)
 const hit=!foe.dead&&t>=foe.safe&&plausible&&[1,2,3].includes(m.hit)?m.hit:0
 if(hit){foe.dead=true;foe.revive=t+650;c.kills++}
 both(r,{op:'shot',id:c.id,seq:Number.isSafeInteger(m.seq)?m.seq:0,from:m.from,point:m.point,hit,shield:!!m.hit&&t<foe.safe,t})
 if(c.kills>=killLimit(r.mode))finish(r,'end')
 return
 }
 if(!r||r.over||data.length!==36||c.dead||t<r.start)return
 // Read the binary packet in place and reuse all 40 history slots.
 const x=data.readFloatLE(4),y=data.readFloatLE(8),z=data.readFloatLE(12)
 const vx=data.readFloatLE(16),vy=data.readFloatLE(20),vz=data.readFloatLE(24)
 if(!(Math.abs(x)<=36*(c.pool?width:1)&&y>=-.1&&y<=(r.arena.ceiling??27)-1&&Math.abs(z)<=31*(c.pool?width:1)&&vx*vx+vy*vy+vz*vz<=4225&&Math.abs(data.readFloatLE(28))<=7&&Number.isFinite(data.readFloatLE(32))))return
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
 const c={ws,connected:now(),window:now(),packets:0}
 // Recycle waiting sockets while there is still time for an entire duel.
 const refresh=process.env.VERCEL?setTimeout(()=>{if(!c.room)ws.close(1012)},148000):null
 ws.alive=true;ws.on('pong',()=>ws.alive=true)
 ws.on('message',(data,binary)=>receive(c,data,binary))
 ws.on('error',()=>ws.terminate())
 ws.on('close',()=>{
 clearTimeout(refresh)
 if(c.code&&rooms.get(c.code)===c)rooms.delete(c.code)
 if(c.pair)for(const p of c.pair){
 p.pair=null
 if(p!==c){send(p,{op:'cancelled'});p.ws.close(1000)}
 }
 clearTimeout(c.timeout)
 if(c.checkpoint&&transfers.get(c.checkpoint.key)===c)transfers.delete(c.checkpoint.key)
 const queue=queues[c.pool],index=queue?.indexOf(c)
 if(index>=0)queue.splice(index,1)
 if(c.room?.over)release(c.room)
 else if(c.room)finish(c.room,'left')
 })
})
setInterval(()=>{for(const ws of hub.clients){
 if(!ws.alive||ws.bufferedAmount>32768)ws.terminate()
 else if(ws.readyState===1){ws.alive=false;ws.ping()}
}},4000).unref()
export default server
