import {listen,water,strike,release,reflection,remoteShot} from './room'
import {particles,resetFX,wake,foot,impact,burst,runnels} from './effects'
import {bloody} from './impacts'
import {seconds,modeName,killLimit} from './modes'
import {medals,longshotDistance} from './medals'
import {enqueue,resetMedals,paintMedals,primeIcons,recap} from './insignia'
import {reward} from './audio'
import {pressJump} from './steer'
import {equip,choice,look,readLook,shelves} from './cosmetics'
import {previewer} from './preview'
import {recorder,poseAt,closest,timeline,shotAt,draw as drawTime} from './replay'
const collection=new Map()
let awards=[]
import {spawnProtection,width as span,height as rise,player,boostCooldown,arenas,validMap,winner} from './arenas'
import {controller,styles,adaptiveSkill} from './bot'
import {network} from './network'
import {atmosphere,launch,ignite,update,remnant,disturb} from './ambience'
import {indexStone,near,castStone} from './surface'
import {settleBolts,clean,lodge,count,splatter,bloodVertices} from './impacts'
import {V,pi,TAU,cos,sin,clamp,scene,cam,gl,blocks,arenaId} from './world'
import {lightFrame,fadeLights,flareAt,court,flames} from './court'
import {indexTargets,indexBlocks,motion,floor,wall,intersect} from './motion'
import {outline,wave,explode,crossbow,knight,trace,shatter,animate,hand,eye,replayBolt} from './actors'
import {start,stop,sound,toggle} from './audio'
const $=id=>document.getElementById(id),hud=$('hud'),c=hud.getContext('2d'),menu=document.querySelector('main'),play=$('start')
const zoomFov=()=>76-30*zoom
const baseHalfFov=Math.tan(38*pi/180)
let mode='duel',searchMode='any'
let restart=0,land=0,rebirth=0,veil=0,victory=0,zoom=0,banner='',bannerUntil=0,remaining=seconds(mode)
const respawnDelay=.65,botRespawnDelay=1.1
let budget=1,elapsedWindow=0,slow=0,framesSeen=0
let quality=.8,width,height,ratio,running=false,done=false,keys={},yaw=0,pitch=0,age=0,kick=0,hit=0,flash=0,wind=0,jump=0,boost=0,fire=0,side=0,walk=0,streak=0
const worlds=[]
let active=-1,practice=0,positions=[]
const arenaScale=V(span,rise,span)
function loadMap(id){
 if(!validMap(id)||id===active)return
 if(active>=0)scene.remove(...worlds[active].objects)
 active=arenaId.value=id
 blocks.length=0
 const cached=worlds[id]
 if(cached){
 scene.add(...cached.objects);scene.fog=cached.fog;blocks.push(...cached.blocks)
 }else{
 const old=new Set(scene.children)
 court();atmosphere(flames)
 // Bake masonry once so the support and shot index reads world coordinates.
 for(const obj of scene.children){
 if(old.has(obj)||obj===cam||obj.isLight)continue
 if(obj.name==='masonry'){
 for(const m of obj.children)m.geometry.scale(span,rise,span)
 }else{
 obj.position.multiply(arenaScale);obj.scale.multiply(arenaScale)
 }
 }
 for(const b of blocks){
 b.x0*=span;b.x1*=span;b.z0*=span;b.z1*=span;b.y0*=rise;b.y1*=rise;b.radius*=span
 }
 scene.fog.density/=span
 worlds[id]={objects:scene.children.filter(obj=>obj!==cam&&!old.has(obj)),fog:scene.fog,blocks:blocks.slice()}
 }
 indexBlocks();indexStone()
 positions=[...arenas[id].starts,...arenas[id].spawns]
}
loadMap(0)
gl.autoClear=false
gl.info.autoReset=false
const bow=crossbow(),me={i:-1,p:V(),v:V(),forward:V(),model:null}
const actors=[me],bots=[],pool=[]
function roster(size){
 while(pool.length<size){
 const i=pool.length,model=knight(i)
 indexTargets(model.targets)
 pool.push({i,p:V(),v:V(),forward:V(),model})
 }
 actors.length=1;bots.length=0
 for(const b of pool){
 b.model.g.visible=b.model.shade.visible=b.i<size
 if(b.i<size){actors.push(b);bots.push(b)}
 }
}
function topScore(){
 let score=0
 for(const b of bots)score=Math.max(score,b.kills)
 return score
}
function nearestBot(){
 let closest=bots[0],best=Infinity
 for(const b of bots)if(!b.dead){
 const d=me.p.distanceToSquared(b.p)
 if(d<best){closest=b;best=d}
 }
 return closest
}
const tossDuration=.78,spins=[0,1,3,5]
let styleId=0,manual=0,lowFX=false,perfect=false,revenge=false,heads=0,chain=0
let lastDust=-10,zoomAt=-10,nearAt=-10,nearSide=0,lastKill=-10,flourish=0,airUntil=0,airShot=0,shotSeq=0,predicted=0
let online=false,duel=false,spawnPending=false,notice='',noticeUntil=0
const difficulty=adaptiveSkill()
let setupPending=true
const net=network(networkEvent)
const aimHistory=Array.from({length:48},()=>({t:-10,y:0,p:0}))
const pending=new Map()
const tape=recorder()
let finalKill=null,replay=null,rivalLook=readLook()
let sample=0
function snapshot(d,length,victim){
 let flick=false
 for(const h of aimHistory)if(age-h.t<=.15&&age>=h.t&&Math.hypot((yaw-h.y)*cos(pitch),pitch-h.p)>.56){flick=true;break}
 let thread=false
 if(victim&&length>6){
 const ray=V()
 for(const offset of [V(.19,0,0),V(-.19,0,0),V(0,.19,0),V(0,-.19,0)]){
 ray.copy(offset).applyQuaternion(cam.quaternion).add(cam.position)
 const wall=castStone(ray,d,length-.6)
 if(wall&&wall.point.distanceTo(ray)>.6){thread=wall.point;break}
 }
 }
 return {at:age,air:!me.ground,flying:!victim?.ground,fast:me.v.length()>22,
 distance:length,closeCall:age-nearAt<.7,thread,flick,quick:keys.ShiftLeft&&age-zoomAt<.24,
 last:remaining<=3,winning:me.kills>=killLimit(mode)-1||remaining<=3&&me.kills===topScore(),
 revenge,broken:victim?.chain||0,shot:me.shots+1}
}
let head=false
// Cache the leaderboard until a statistic, rival or resolution changes.
const spokes=Array.from({length:46},(_,i)=>[cos(i*2.39996),sin(i*2.39996)])
const boardLayer=document.createElement('canvas'),bc=boardLayer.getContext('2d')
let boardKey=-1,boardName=''
const timerLayer=document.createElement('canvas'),tc=timerLayer.getContext('2d')
let timerKey=-1
function scoreClock(y){
 const secs=Math.ceil(remaining),rival=topScore(),key=(secs*21+me.kills)*21+rival
 if(key!==timerKey){
 timerKey=key
 tc.clearRect(0,0,180,60)
 tc.font='30px BoltDigits,Georgia';tc.textAlign='center'
 tc.fillStyle='#ffdd97';tc.fillText(me.kills,35,45)
 tc.fillStyle='#ff8491';tc.fillText(rival,145,45)
 tc.fillStyle='#fff0c9';tc.font='24px BoltDigits,Georgia'
 tc.fillText(Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0'),90,43)
 }
 c.drawImage(timerLayer,-90,-y,180,60)
}
const names=['You','Maw','Vex','Belial','Scorn','Ash']
function board(){
 const heightPx=29+19*actors.length
 let key=actors.length
 for(const a of actors)key=Math.imul(key,31)+a.shots+1024*a.deaths+32768*a.kills|0
 if(boardKey!==key||boardName!==names[1]){
 boardName=names[1]
 boardKey=key
 bc.clearRect(0,0,208,126);bc.textAlign='center'
 bc.fillStyle='#0d0816ac';bc.fillRect(0,0,207,heightPx)
 bc.fillStyle='#ffcf90';bc.font='15px BoltDigits,Georgia'
 for(let [s,x] of [['K',111],['D',140],['ACC',179]])bc.fillText(s,x,17)
 bc.textAlign='left';bc.fillText('First to '+killLimit(mode),9,17)
 let y=38
 for(let a of [...actors].sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths)){
 if(a===me){bc.fillStyle='#eaa95f39';bc.fillRect(0,y-14,207,19)}
 bc.fillStyle=a===me?'#ffe19a':'#fff3e4';bc.font='17px BoltDigits,Georgia';bc.textAlign='left';bc.fillText(names[a.i+1],9,y)
 bc.textAlign='center';bc.font='16px BoltDigits,Georgia';bc.fillText(a.kills,111,y);bc.fillText(a.deaths,140,y);bc.fillText(a.shots?Math.round(100*a.kills/a.shots)+'%':'—',179,y)
 y+=19
 }
 }
 c.drawImage(boardLayer,16-width/2,17-height/2,207,124)
}
let events=[],frames=[]
function log(...v){if(!inspecting)return;events.push([+age.toFixed(3),...v]);if(events.length>300)events.shift()}
function resize(){
 budget=1;elapsedWindow=slow=framesSeen=0
 width=innerWidth;height=innerHeight;ratio=Math.min(devicePixelRatio,1.6,Math.sqrt(2600000/(width*height)))
 boardKey=timerKey=-1
 boardLayer.width=Math.ceil(207*ratio);boardLayer.height=Math.ceil(124*ratio)
 timerLayer.width=Math.ceil(180*ratio);timerLayer.height=Math.ceil(60*ratio)
 bc.scale(boardLayer.width/207,boardLayer.height/124)
 tc.scale(timerLayer.width/180,timerLayer.height/60)
 hud.width=width*ratio;hud.height=height*ratio;hud.style.width=width+'px';hud.style.height=height+'px'
 c.setTransform(ratio,0,0,ratio,0,0);gl.setPixelRatio(Math.min(ratio,Math.sqrt(2073600/(width*height)))*quality);gl.setSize(width,height)
 for(let a of [cam,eye]){a.aspect=width/height;a.updateProjectionMatrix()}
 if(!running)render()
}
function spawn(a,first=false){
 let pos=positions[a.i+1],best=-Infinity
 a.oldX=a.oldZ=a.bank=a.tilt=a.squat=a.chain=a.turn=a.impulse=a.airtime=0;a.flow=false;a.blind=a.detour=0;a.route=null
 a.focus=null;a.retarget=age+.045*(a.i+1)
 if(!first||bots.length>1&&a.i>0)for(const q of positions){
 const r=V(...q)
 let other,len=Infinity
 for(const b of actors)if(b!==a&&!b.dead&&(!first||b.i<a.i)){
 const distance=b.p.distanceTo(r)
 if(distance<len){other=b;len=distance}
 }
 let score=Math.random()*7
 if(other){
 r.y+=1.2*player
 const delta=at(other).sub(r)
 score+=Math.min(28,len)-Math.max(0,len-46)*.65+(wall(r,delta.normalize())>=len-.2?6:0)
 if(len<21)score-=(21-len)*3
 }
 if(score>best){best=score;pos=q}
 }
 a.p.set(...pos);a.v.setScalar(0);a.forward.set(-a.p.x,0,-a.p.z).normalize()
 Object.assign(a,{ground:true,dead:0,safe:age+spawnProtection,grace:.08,step:0,boost:0,cd:a===me?0:1+Math.random(),target:null,lock:0,change:0,side:1,blocked:false,jumped:false,landed:false,launched:false})
 if(a===me){
 yaw=Math.atan2(a.p.x,a.p.z);pitch=first?.054:0;kick=fire=jump=boost=wind=walk=0;streak=0
 }
 if(a!==me)a.brain.spawn(a,age)
 for(const b of bots)if(b.focus===a||bots.length===1&&a===me){
 b.brain.playerSpawn(age)
 if(!first)b.brain.hear('spawn',a.p,b,age)
 }
 log('spawn',a.i)
}
function reset(){
 elapsedWindow=slow=framesSeen=0
 endReplay();finalKill=null;tape.clear()
 remnant(V(),-5);disturb(V(),V(),-5)
 roster(!online&&mode==='deathmatch'?4:1)
 for(const b of bots){
 const style=b.i
 b.brain=controller(1,style,{difficulty,warmup:online,arena:arenas[active],wall,cast:castStone,near,motion,fire:shoot,log})
 names[b.i+1]=b.brain.persona
 const {trim,horns}=b.model
 trim.color.setHex(styles[style][7])
 horns.rotation.x=[0,-.43,-.75,.23][style]
 }
 boardKey=-1
 resetFX();pending.clear();heads=chain=manual=0;revenge=perfect=false
 lastDust=lastKill=nearAt=zoomAt=-10;awards=[];resetMedals();collection.clear()
 for(const h of aimHistory)h.t=-10
 flourish=airUntil=airShot=0;closeChat();feed.replaceChildren()
 spawnPending=false
 restart=land=rebirth=veil=0;fadeLights(10);ignite(-5);launch(V(),-5);victory=0;remaining=seconds(mode);zoom=0;banner='';bannerUntil=0;clean();age=kick=hit=flash=wind=0;events=[];frames=[];done=false;keys={};animate(10)
 for(let a of actors){a.shots=a.kills=a.deaths=0;spawn(a,true)}
 $('tag').textContent=''
}
const at=(a,y=a.model?1.23125:.985*player)=>a.p.clone().add(V(0,y,0))
function camera(){
 cam.position.copy(me.p);cam.position.y+=1.255*player-me.step
 cam.rotation.set(pitch,yaw,0,'YXZ');cam.updateMatrixWorld()
 me.forward.set(-sin(yaw),0,-cos(yaw))
}
function enterDuel(pos,id){
 const a=id===net.id?me:bots[0]
 a.p.set(...pos);a.v.setScalar(0);a.forward.set(-a.p.x,0,-a.p.z).normalize()
 a.dead=0;a.safe=age+spawnProtection;a.ground=true;a.step=0;a.grace=.08;a.oldX=a.oldZ=a.bank=a.tilt=a.squat=a.turn=a.chain=a.boost=a.cd=a.impulse=a.airtime=0;a.flow=false
 a.target=null;a.lock=0;a.jumped=a.launched=a.landed=false
 if(a===me){
 yaw=Math.atan2(pos[0],pos[2]);pitch=0;land=jump=fire=boost=walk=zoom=wind=kick=streak=rebirth=0
 spawnPending=false
 }
}
let privateMatch=false
function networkEvent(m){
 if(m.op==='hosted'){
 $('copyCode').textContent=m.code;$('copyCode').hidden=false
 $('roomStatus').textContent='Waiting for rival'
 return
 }
 if(m.op==='paired'){
 mode=m.mode;loadMap(m.map);reset()
 $('copyCode').hidden=true;$('enterRoom').hidden=false
 $('roomStatus').textContent=modeName(mode)+' · '+arenas[m.map].name
 return
 }
 if(m.op==='cancelled'||m.op==='invalid'){
 leaveRoom(m.op==='invalid'?'Code unavailable':'Room closed')
 return
 }
 if(m.op==='ballot'){paintVote(m.votes);countdown(m.until);return}
 if(m.op==='winner'){setWinner(m.map,m.votes);enterNext();return}
 if(m.op==='departed'){
 if(privateMatch){leaveRoom('Room closed');return}
 if(done||victory||replay){setWinner(chosen??myVote??active,[])}
 else if(online&&running)net.connect(active,searchMode)
 return
 }
 if(m.op==='look'){rivalLook=readLook(m.look);return}
 if(m.op==='match'){
 rivalLook=readLook();net.send({op:'look',look:look()})
 mode=m.mode??'duel'
 loadMap(m.map??0)
 reset();duel=true;names[1]='Rival';veil=1;notice=''
 enterDuel(arenas[active].starts[0],0);enterDuel(arenas[active].starts[1],1)
 return
 }
 if(m.op==='left'){
 duel=false;names[1]='Maw';reset();veil=1;notice='Rival left';noticeUntil=3
 if(!running)net.close()
 return
 }
 if(!duel)return
 if(m.op==='chat'){showChat(m);return}
 if(m.op==='end'){
 beginVote(m.until,m.exclude??3)
 me.kills=m.score[net.id];bots[0].kills=m.score[1-net.id]
 victory=1.35
 if(!running)finish()
 return
 }
 if(m.op==='spawn'){
 enterDuel(m.p,m.id)
 if(m.id===net.id){veil=1;sound('revive')}
 return
 }
 if(m.op==='shot'){
 const own=m.id===net.id,a=own?me:bots[0],victim=own?bots[0]:me
 const p=V(...m.from),point=V(...m.point),d=point.clone().sub(p).normalize()
 a.safe=age
 if(!own){
 a.shots++
 const start=p.clone().addScaledVector(d,.54)
 trace(start,point,false,m.hit===2,a.chain,rivalLook.trail.color)
 disturb(start,point,age);wake(start,point,m.hit===2,a.chain,false)
 flareAt(p,9,true);flareAt(point,m.hit?49:6)
 incoming(p,d,point,m.hit||m.shield)
 if(!m.hit&&!m.shield)miss(p,d,castStone(p,d,155))
 }
 const facts=own?pending.get(m.seq):null
 if(own){pending.delete(m.seq);if(!m.hit)chain=heads=0}
 if(m.shield)wave(point,1.35,0x6affff)
 if(m.hit){
 victim.headHit=m.hit===2;victim.lowHit=m.hit===3
 kill(a,victim,d,point,own&&m.seq===predicted,own&&m.seq===airShot,facts,p)
 }
 }
}
function finish(){
 endReplay()
 if(online&&!duel){reset();veil=1;return}
 if(!online)beginVote()
 done=true
 let other=topScore()
 let outcome=me.kills===other?'Draw':me.kills>other?'Victory':'Defeat'
 $('outcome').textContent=outcome
 $('score').textContent=me.kills+'   –   '+other
 $('accuracy').textContent=(me.shots?Math.round(100*me.kills/me.shots):0)+'% accuracy'
 $('results').classList.toggle('loss',other>me.kills)
 recap(collection,$('collection'));reward([...collection.keys()],true)
 pause();document.exitPointerLock()
}
function incoming(p,d,point,blocked){
 remoteShot(p)
 if(blocked||me.dead)return
 // Only count bolts that travel past the listener before striking scenery.
 const along=cam.position.clone().sub(p).dot(d)
 if(along<=0||along*along>=p.distanceToSquared(point))return
 const pass=cam.worldToLocal(p.clone().addScaledVector(d,along))
 const proximity=1-pass.length()/2.4
 if(proximity<=0)return
 nearAt=age;nearSide=pass.x<0?-1:1
 sound('flyby',clamp(pass.x*1.55,-.94,.94),proximity*(2-proximity))
}
function miss(p,d,h){
 if(!h)return
 const kind=bloody(h.point)
 if(h.kind!=='water')lodge(p,d,h)
 impact(h,kind);strike(h.point,h.kind==='water')
 if(h.kind!=='water'&&!lowFX)shatter(h.point,false)
}
function shoot(a,p,d){
 a.safe=age;const surface=castStone(p,d,155)
 let dist=surface?.point.distanceTo(p)??155,victim
 for(let b of actors)if(!b.dead&&a!==b){
 let t=intersect(p,d,b,dist)
 if(b.model?Number.isFinite(t):t<dist){dist=t;victim=b}
 }
 let own=a===me,point=victim?.model?victim.contact.clone():p.clone().addScaledVector(d,dist)
 let from=own?cam.localToWorld(V(.066,-.221,-1.36)):p.clone().addScaledVector(d,.54)
 const facts=own?snapshot(d,dist,victim):null
 if(own)perfect=a.shots>0&&a.cd>=-.018
 const skull=!!victim?.headHit&&age>=victim.safe
 trace(from,point,own,skull,a.chain,own?choice('trail').color:undefined);disturb(from,point,age);wake(from,point,skull,a.chain,own&&perfect);flareAt(from,own?4:9,true);flareAt(point,victim?49:6);wave(point,victim?3.3:.86,victim?0xff6231:0xffbd57)
 if(own){flourish=0;a.cd=.54;kick=1;fire=0;sound('shot');reflection()}
 else{a.cd=.54;incoming(p,d,point,victim)}
 if(!duel)heard('shot',a)
 a.shots++
 if(duel){
 const seq=++shotSeq
 pending.set(seq,facts);pending.delete(seq-12)
 if(!me.ground)airShot=seq
 if(victim&&age>=victim.safe){predicted=seq;sound(victim.headHit?'head':'hit')}
 net.send({op:'shot',seq,stamp:net.elapsed(),from:p.toArray(),point:point.toArray(),hit:victim?(victim.headHit?2:victim.lowHit?3:1):0})
 if(!victim){miss(p,d,surface)}
 return
 }
 if(own&&(!victim||age<victim.safe))chain=heads=0
 if(victim&&age<victim.safe){wave(point,1.35,0x6affff);log('shield',victim.i);shatter(point,false);return}log('shot',a.i,victim?.i??null,victim?.headHit)
 if(victim)kill(a,victim,d,point,false,own&&!me.ground,facts,p)
 else {miss(p,d,surface)}
}
function kill(a,victim,d,point,played=false,air=false,facts=null,from=at(a)){
 const own=a===me
 capture(a,victim,from,point,d,own?facts?.at:undefined)
 if(!duel){
 if(!own)a.brain.result(true,a,age,victim===me)
 if(victim!==me)victim.brain.result(false,victim,age,own)
 }
 if(own&&!played)sound(victim.headHit?'head':'hit')
 splatter(at(victim),d,runnels);a.chain=(a.chain||0)+1;victim.dead=victim!==me&&!duel?botRespawnDelay:respawnDelay;victim.deaths++;a.kills++
 if(own){
 const centre=at(victim)
 release(centre);remnant(centre,age)
 const info=facts||snapshot(d,point.distanceTo(cam.position),victim)
 // Start only after a confirmed kill, including ordinary body hits.
 styleId=spins[(me.kills-1)%spins.length]
 flourish=tossDuration
 lastKill=age
 head=victim.headHit;heads=head?heads+1:0;chain++
 awards=medals({...info,head,heads,low:victim.lowHit,chain,streak:streak+1})
 for(const name of awards)collection.set(name,(collection.get(name)||0)+1)
 enqueue(awards,age)
 banner=awards[0]||'';bannerUntil=age+1.65+.38*(awards.length-1)
 revenge=false
 const ground=burst(centre,d,head,victim.lowHit,info.fast)
 explode(centre,victim.model.g.rotation.y,d,ground,info.fast,lowFX,head,info.distance>=longshotDistance,choice('death'))
 if(info.flying)wave(centre,2.8,0xff7850,true)
 if(info.closeCall||info.broken>=5)wave(centre,4,0xff244b)
 if(info.thread)shatter(info.thread,false)
 if(info.thread||info.quick||info.distance>=longshotDistance)wave(point,2.1,0xc4ebff)
 if(info.air&&info.flying){
 wave(centre,3.3,0xffce61,false,1)
 wave(centre,3.3,0xffce61,false,-1)
 }
 if(info.distance<4){shatter(point,true);wave(point,1.8,0xff2432)}
 if(info.last||chain>=3)wave(point,3.7,0xffd886)
 flareAt(centre,air?96:68)
 if(air){
 airUntil=age+1.06
 wave(centre,4.2,0xffda78,true);wave(centre,2.6,0x97eaff)
 log('airKill')
 }
 }else shatter(at(victim),true)
 if(own){log('kill',banner);hit=.69;ignite(age);streak++;log('combo',streak)}
 if(victim===me){chain=heads=0;revenge=true;flash=.51;sound('death')}
 if(a.kills>=killLimit(mode)&&!duel){
 victory=1.35;return
 }

}
// Keep the newest kill. Whichever one is last becomes the replay.
function capture(a,victim,from,point,d,when){
 if(online&&!duel)return
 const frames=tape.copy(age-1.1)
 if(frames.length<8)return
 const own=a===me,custom=own?{trail:choice('trail'),death:choice('death')}:duel?rivalLook:readLook()
 finalKill={frames,killer:a.i,victim:victim.i,from:from.clone(),point:point.clone(),d:d.clone(),
 head:victim.headHit,end:when??closest(frames,victim.i+1,point,age-.45),...custom}
}
const replayPose={},replayTarget=V()
function startReplay(){
 const length=finalKill.from.distanceTo(finalKill.point)
 replay={...finalKill,length,line:timeline(length),t:0,shot:false,hit:false}
 animate(10);resetFX()
 replayBolt.paint(replay.trail.color??0xff9e32)
 for(const b of bots){b.lock=0;b.safe=-1;b.chain=0}
 // My own body has no model. The unseen shooter lends theirs.
 if(replay.victim<0)bots.find(b=>b.i===replay.killer).model.trim.color.setHex(0xe0a33c)
}
function endReplay(){replay=null;replayBolt.g.visible=false}
function stepReplay(dt){
 const r=replay
 r.t+=dt;age+=dt;fadeLights(dt);settleBolts(dt);animate(dt*(r.hit?.36:.5))
 if(!r.shot&&r.t>=drawTime){r.shot=true;sound('shot',0,.75)}
 if(!r.hit&&r.t>=r.line.impact){
 r.hit=true
 const pose=poseAt(r.frames,r.victim+1,r.end,replayPose)
 const centre=V(...pose.p);centre.y+=1.23125
 const ground=burst(centre,r.d,r.head,false,false)
 explode(centre,Math.atan2(...pose.forward),r.d,ground,false,lowFX,r.head,r.length>=longshotDistance,r.death)
 flareAt(centre,90);wave(centre,4,r.trail.color??0xff7850);sound(r.head?'head':'hit');release(centre)
 }
 if(r.t>=r.line.total)finish()
}
function renderReplay(){
 const r=replay,s=shotAt(r.t,r.length,r.line),now=r.end+s.time
 for(const b of bots){
 const shooter=b.i===r.killer,lent=shooter&&r.victim<0
 const pose=poseAt(r.frames,lent?0:b.i+1,now,replayPose)
 b.p.set(...pose.p);b.v.set(...pose.v);b.forward.set(pose.forward[0],0,pose.forward[1]);b.ground=pose.ground
 const victim=lent||b.i===r.victim
 b.dead=victim?Number(r.hit):Number(shooter||pose.dead)
 }
 pose(now)
 const fov=s.phase===0?76:s.phase===1?76-18*Math.sin(pi*s.u*.5):58
 if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
 const lift=s.phase===2?.16+.5*s.u:.16*(s.phase||s.u)
 cam.position.copy(r.from).addScaledVector(r.d,s.eye);cam.position.y+=lift
 replayTarget.copy(r.from).addScaledVector(r.d,Math.max(s.eye+6,r.length))
 cam.up.set(0,1,0);cam.lookAt(replayTarget);cam.updateMatrixWorld()
 replayBolt.g.visible=!r.hit
 replayBolt.g.position.copy(r.from).addScaledVector(r.d,s.bolt);replayBolt.g.position.y-=.1*(1-s.u)*(s.phase===0?1:s.phase===1?.5:0)
 replayBolt.g.lookAt(replayTarget.copy(replayBolt.g.position).sub(r.d))
 replayBolt.body.rotation.z=r.t*9
 lightFrame(age);update(age,lowFX)
 gl.info.reset();gl.clear();gl.render(scene,cam)
 drawReplay(s)
}
function drawReplay(s){
 const r=replay,x=width/2,y=height/2,bar=height*.1
 c.clearRect(0,0,width,height)
 c.save();c.translate(x,y)
 if(s.phase===1){
 const rush=Math.sin(pi*s.u)*.6
 c.save();c.scale(x,y);c.strokeStyle='rgba(255,224,178,'+rush*.5+')';c.lineWidth=.002;c.beginPath()
 for(let i=0;i<46;i++){
 const [dx,dy]=spokes[i],q=.62+(i%7)*.04+.2*((r.t*4+i*.37)%1)
 c.moveTo(q*dx,q*dy);c.lineTo((q+.2)*dx,(q+.2)*dy)
 }
 c.stroke();c.restore()
 }
 const open=clamp(r.t*4,0,1)
 c.fillStyle='#09060d';c.fillRect(-x,-y,width,bar*open);c.fillRect(-x,y-bar*open,width,bar*open)
 c.globalAlpha=open;c.textAlign='center';c.shadowColor='#080410';c.shadowBlur=0
 c.fillStyle='#ffdd97';c.font=Math.round(clamp(height*.045,20,40))+'px BoltDigits,Georgia'
 c.fillText('Final kill',0,-y+bar*.68)
 c.fillStyle='#fff0c9';c.font=Math.round(clamp(height*.027,15,24))+'px BoltDigits,Georgia'
 c.fillText([names[r.killer+1],r.head&&'Headshot',Math.round(r.length)+' units'].filter(Boolean).join('   ·   '),0,y-bar*.52)
 c.fillStyle='#d9bb91';c.font='15px Georgia'
 c.fillText('Click to skip',0,y-bar*.17)
 c.restore()
}
const splash={point:V(),normal:V(0,1,0),kind:'water'}
function spray(p){
 if(!water(p))return
 splash.point.copy(p);splash.point.y=.066
 impact(splash,false);strike(splash.point,true)
}
function heard(kind,source){
 for(const b of bots)if(b!==source&&(bots.length===1||b.focus===source))
 b.brain.hear(kind,source.p,b,age)
}
// Stagger vision checks and favour a sustained lock over twitching between rivals.
const sightOrigin=V(),sightRay=V()
function opponent(a){
 if(bots.length===1)return me
 if(age<a.retarget&&(!a.focus||!a.focus.dead))return a.focus||me
 a.retarget=age+.23+Math.random()*.09
 sightOrigin.copy(a.p);sightOrigin.y+=1.255*player
 let best=-Infinity,target=null
 for(const b of actors){
 if(b===a||b.dead)continue
 sightRay.copy(b.p).sub(sightOrigin);sightRay.y+=.96*player
 const range=sightRay.length()
 sightRay.normalize()
 const facing=sightRay.dot(a.forward)
 if(range>58||facing<-.14||castStone(sightOrigin,sightRay,range-.24,true))continue
 const score=facing*12-range*.48+(b===a.focus?14:0)-(b.safe>age?24:0)
 if(score>best){best=score;target=b}
 }
 if(!target){
 // With no sighting, avoid biasing every patrol toward the first player.
 if(a.focus&&!a.focus.dead)target=a.focus
 else{
 let count=0
 for(const b of actors)if(b!==a&&!b.dead&&Math.random()*++count<1)target=b
 }
 }
 if(target!==a.focus){
 a.focus=target;a.brain.playerSpawn(age);a.lock=0
 }
 return target||me
}
function bot(a,dt){
 a.brain.tick(a,opponent(a),age,dt)
 if(a.launched){
 spray(a.p);launch(a.p,age);wave(a.p,3,0xff8746,true);flareAt(a.p,12)
 sound('boost',clamp(cam.worldToLocal(a.p.clone()).x/14,-1,1),.44)
 }
 a.landed=a.jumped=a.launched=false
}
const wish=V(),boostDir=V(),marker=V()
function tick(dt){
 if(privateMatch&&!duel)return
 if(replay){stepReplay(dt);return}
 if(restart>0){restart-=dt;veil=1-restart/.15;if(restart<=0){reset();veil=1}return}
 flourish=Math.max(0,flourish-dt);settleBolts(dt)
 fadeLights(dt);land=Math.max(0,land-dt)
 if(victory>0){victory-=dt;me.cd-=dt;flash=Math.max(0,flash-dt);age+=dt;zoom*=Math.exp(-dt*7);animate(age-lastKill<1.5?dt*.48:dt);hit=Math.max(0,hit-dt);kick=Math.max(0,kick-6*dt);if(victory<=0){if(finalKill)startReplay();else finish()}return}
 if(!rebirth&&!spawnPending)veil=Math.max(0,veil-dt*3.25)
 if(duel&&net.elapsed()<0){jump=boost=fire=0;return}
 age+=dt;remaining=Math.max(0,seconds(mode)-(duel?net.elapsed()/1000:age))
 if(!duel&&remaining<.000001){remaining=0;victory=1.35;return}
 const look=aimHistory[sample++%48];look.t=age;look.y=yaw;look.p=pitch
 zoom+=((keys.ShiftLeft&&!me.dead?1:0)-zoom)*(1-Math.exp(-dt*30))
 hit=Math.max(0,hit-dt);flash=Math.max(0,flash-dt);kick=Math.max(0,kick-dt*5.8);wind=Math.max(0,wind-dt*2.45)
 animate(dt)
 for(let a of actors){
 if(duel&&a!==me){if(a.dead)a.dead=Math.max(.001,a.dead-dt);continue}
 if(a.dead){
 if(a===me){
 a.dead=Math.max(.001,a.dead-dt)
 if(rebirth>0){rebirth-=dt;veil=1-Math.max(0,rebirth)/.18
 if(rebirth<=0){
 rebirth=0
 if(duel){net.send({op:'spawn'});spawnPending=true}
 else {spawn(me);zoom=0;sound('revive')}
 }}
 }else{a.dead=Math.max(0,a.dead-dt);if(!a.dead)spawn(a)}
 continue
 }

 a.cd-=dt
 if(victory>0)return; if(a!==me){bot(a,dt);if(done)return;continue}
 me.forward.set(-sin(yaw),0,-cos(yaw))
 let h=Number(!!keys.KeyD)-Number(!!keys.KeyA),z=Number(!!keys.KeyW)-Number(!!keys.KeyS)
 side+=(h-side)*dt*9
 wish.set(cos(yaw)*h,0,-sin(yaw)*h).addScaledVector(a.forward,z).normalize()
 let bounce=null
 if(boost>0&&a.boost<=0){
 camera()
 if(near(cam.position,cam.getWorldDirection(boostDir)))bounce=boostDir
 else boost=0
 }
 motion(a,wish,jump>0||keys.Space,bounce,dt)
 walk+=a.ground?Math.hypot(a.v.x,a.v.z)*dt:0
 if(a.ground&&side*h<-.5&&!lowFX&&age-lastDust>.23){foot(a.p);lastDust=age}
 if(a.hopped){a.hopped=false;sound('hop');wave(a.p,1.5,0xffd27a,true);wind=Math.max(wind,.55);log('hop')}
 if(a.jumped){sound('jump');a.jumped=false;jump=0;log('jump')}
 if(a.launched){if(!duel)heard('boost',a);spray(a.p);launch(a.p,age);wave(a.p,3,0xffaa46,true);flareAt(a.p,12);sound('boost');a.launched=false;wind=1;boost=0;log('boost')}
 if(a.landed){spray(a.p);foot(a.p);if(!duel)heard('land',a);land=.22;wave(a.p,1.9,0xd08f56,true);sound('land');a.landed=false}
 if(fire>0&&a.cd<=0){camera();shoot(me,cam.position.clone(),cam.getWorldDirection(V()));if(done)return}
 }
 tape.record(age,actors)
 jump-=dt;boost-=dt;fire-=dt
}
function pose(now){
 for(let a of bots){
 let {g,body,legs,mark,shade,light}=a.model
 g.visible=shade.visible=!a.dead
 if(a.dead)continue
 g.position.copy(a.p);g.rotation.y=Math.atan2(a.forward.x,a.forward.z)
 let stride=a.ground?sin(now*14+a.i)*.7*clamp(a.v.length()/9,0,1):.55
 legs[0].rotation.x=stride;legs[1].rotation.x=-stride
 const stance=duel?null:a.aiPose
 const {weapon,helmet,bolt}=a.model
 const recoil=stance?clamp(a.cd/.54,0,1):0
 const flip=stance?.flip||0
 const elapsed=clamp(now-(a.poseAge??now),.001,.1)
 const accel=clamp(((a.v.x-(a.oldX??a.v.x))*a.forward.z-(a.v.z-(a.oldZ??a.v.z))*a.forward.x)*.0014/elapsed,-.18,.18)
 a.poseAge=now;a.oldX=a.v.x;a.oldZ=a.v.z
 const lateral=a.v.x*a.forward.z-a.v.z*a.forward.x
 a.tilt+=(accel-a.tilt)*(1-Math.exp(-elapsed*14))
 a.bank+=(clamp(-lateral*.005,-.12,.12)-a.bank)*(1-Math.exp(-elapsed*9))
 const squat=a.ground?Math.max(0,a.squat-elapsed*6):clamp(-a.v.y*.05,0,1)
 a.squat=squat
 body.position.y=Math.abs(stride)*.048-Math.max(squat,stance?.land||0)*.084
 body.rotation.z=a.bank-a.tilt*.45
 body.rotation.y=-(stance?.lean||0)*.44
 // Counter the bank at the neck; the helmet and its mesh move together.
 helmet.position.x=1.69*sin(body.rotation.z)
 helmet.rotation.z=-body.rotation.z
 helmet.rotation.y=-body.rotation.y
 helmet.rotation.x=-(stance?.pitch||0)*.48
 weapon.rotation.y=-body.rotation.y
 weapon.position.y=1.18+(stance?.raise||0)*.17+.56*sin(flip*pi)
 weapon.rotation.x=-(stance?.pitch||0)+.23*(1-(stance?.raise??1))+.61*sin(recoil*pi)-flip*TAU
 weapon.rotation.z=-body.rotation.z
 bolt.visible=recoil<.44
 bolt.position.z=.07-.5*recoil
 const trail=a.ground?0:clamp(-lateral*.019,-.43,.43)
 legs[0].rotation.z=legs[1].rotation.z=trail
 if(!a.ground){
 const sweep=clamp(a.v.dot(a.forward)*.021,-.45,.48)
 legs[0].rotation.x=.11+sweep;legs[1].rotation.x=-.13+sweep
 }
 const safe=now<a.safe
 outline(a.model,safe)
 mark.visible=!safe&&a.lock>0&&a.target===me
 mark.quaternion.copy(g.quaternion).invert().multiply(cam.quaternion)
 mark.scale.setScalar(.62+Math.max(0,a.lock)*2)
 light.material.color.setHex(safe?0x2a80ff:a.chain>=10?0xffdb78:0xff1532)
 light.scale.setScalar(mark.visible?3.2:1.69+Math.min(10,a.chain||0)*.13)
 shade.position.set(a.p.x,floor(a.p,0)+.022,a.p.z)
 }
}
function render(){
 if(replay){renderReplay();return}
 const fov=zoomFov()-(victory>0&&age-lastKill<1.5?8*clamp((1.35-victory)*1.5,0,1):0);if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
 camera()
 pose(age)
 lightFrame(age);update(age,lowFX)
 bow.update(me.cd,kick,Math.sin(walk*1.6)*.006-.03*Math.sin(land*14.28),side,clamp(me.v.length()/30,0,1),1-flourish/tossDuration,styleId,streak,age,perfect,lowFX)
 gl.info.reset();gl.clear();gl.render(scene,cam)
 // While scoped, let the toss rise into the right edge and fall out again.
 const scopedToss=flourish>0
 if((zoom<.999||scopedToss)&&(!me.dead||me.dead>respawnDelay-.25)){
 const lift=scopedToss?Math.sin(pi*flourish/tossDuration)**2:0
 bow.g.position.y-=zoom*(.93-.57*lift)+(me.dead?(respawnDelay-me.dead)*3:0)
 gl.clearDepth();gl.render(hand,eye)}
 draw()
}
function announceMedal(name,index){reward([name],false,index);log('medal',name)}
function draw(preview=false){
 c.clearRect(0,0,width,height)
 if(!running&&!preview){if(done){c.fillStyle="#0a040d85";c.fillRect(0,0,width,height)}return}
 let x=width/2,y=height/2
 c.save();c.translate(x,y)
 if(flash>0){c.fillStyle='rgba(180,15,32,'+flash*.62+')';c.fillRect(-x,-y,width,height)}
 c.shadowColor='#080410';c.shadowBlur=0
  c.textAlign='center';board()
 if(online){
 c.font='19px BoltDigits,Georgia';c.fillStyle='#ffe5ab'
 c.fillText(duel?(modeName(mode)+'   '+net.rtt+' ms'):privateMatch?'Waiting for rival':net.status+'   ·   Warm-up',x-116,38-y)
 if(duel&&net.elapsed()<0||!duel&&notice&&age<noticeUntil){
 c.font='32px BoltDigits,Georgia'
 c.fillText(duel?'Match found':notice,0,-y*.31)
 }
 }
 
 scoreClock(y)
 paintMedals(c,age,width,height,announceMedal)
 c.save();c.font='18px BoltDigits,Georgia'
 if(me.dead&&!victory){
 let u=clamp((respawnDelay-me.dead)*2.4,0,1)
 c.fillStyle='rgba(16,3,12,'+u*.58+')';c.fillRect(-x,-y,width,height)
 c.globalAlpha=u;c.fillStyle='#ffcdac';c.font='23px BoltDigits,Georgia'
 c.fillText(me.dead>.001?'Respawn   '+me.dead.toFixed(1):'Click or Space to respawn',0,42)
 c.fillStyle='#ff9057';let w=116*(1-me.dead/respawnDelay);c.fillRect(-w,58,2*w,1)
 }
 else if(me.safe>age){c.fillStyle='#99ffff';c.fillText('◇  '+(me.safe-age).toFixed(1),0,62)}
 if(bots.length===1&&bots[0].dead&&(!banner||age>=bannerUntil)){c.fillStyle='#ffa18d';c.fillText(names[1]+'   '+(bots[0].dead>.001?bots[0].dead.toFixed(1):'†'),0,-y+75)}
 c.restore()
 for(let a of bots)if(!a.dead){
 let q=marker.copy(a.p);q.y+=1.23125;q.applyMatrix4(cam.matrixWorldInverse)
 if(q.z<0&&Math.abs(q.x)<-q.z*.76*cam.aspect&&Math.abs(q.y)<-q.z*.76)continue
 let threat=a.lock>0&&a.target===me
 c.save();c.rotate(Math.atan2(q.x,-q.z));c.translate(0,-Math.min(x,y)*.72)
 c.beginPath();c.moveTo(0,-7);c.lineTo(5,4);c.lineTo(0,1);c.lineTo(-5,4);c.closePath();c.fillStyle=threat?'#ff3350':'#fff3ceab';c.fill()
 if(threat){c.strokeStyle='#ff4664';c.lineWidth=2;c.beginPath();c.arc(0,0,11,0,TAU);c.stroke()}
 c.restore()
 }
 if(nearAt+.25>age&&!me.dead){
 const u=(age-nearAt)*4
 c.save();c.scale(nearSide,1);c.globalAlpha=(1-u)*.68;c.strokeStyle='#ffe3b9'
 c.beginPath()
 for(let j=0;j<4;j++){
 const r=x*(.63+u*.3+j*.025)
 c.moveTo(r,y*.18+j*6);c.lineTo(r+x*.23,y*.35+j*10)
 }
 c.stroke();c.restore()
 }
 const rush=Math.max(wind,clamp((me.v.length()-14)/18,0,1)*.37)*(1-zoom)
 if(rush>.01&&!me.dead){
 c.save();c.scale(x,y);c.strokeStyle='rgba(255,211,149,'+rush*.6+')';c.lineWidth=.002
 c.beginPath()
 for(let i=0;i<46;i++){
 const [dx,dy]=spokes[i],r=.69+(i%7)*.036+(1-rush)*.15+.12*((age*3+i*.37)%1)
 c.moveTo(r*dx,r*dy);c.lineTo((r+.22)*dx,(r+.22)*dy)
 }
 c.stroke();c.restore()
 }
 if(!me.dead){
 c.save()
 const ring=1+.36*clamp(me.cd/.54,0,1)**2
 c.scale(ring,ring);reticle(c);c.restore()
 c.lineWidth=1.7
 if(me.cd>0){
 c.strokeStyle='#fff2ce';c.beginPath();c.arc(0,0,19,pi*1.31,pi*(1.31+.38*(1-me.cd/.54)));c.stroke()
 }
 c.strokeStyle=me.boost>0?'#ddbf94':'#ffd16a';c.beginPath();c.arc(0,0,19,pi*.31,pi*(.31+.38*clamp(1-me.boost/boostCooldown,0,1)));c.stroke()
 if(streak>1){
 c.fillStyle='#ffcb79';for(let j=0;j<Math.min(7,streak);j++)c.fillRect(6*j-(Math.min(7,streak)-1)*3-1,29,2,5)
 }
 if(hit){
 const t=.69-hit,r=10+9*Math.sin(Math.min(1,t/.135)*pi)
 c.save();c.rotate(pi/4);c.globalAlpha=clamp(hit*5,0,1)
 c.fillStyle=head?'#ffdc65':'#ff6542'
 for(let i=0;i<4;i++){c.rotate(pi/2);c.fillRect(r,-1.55,11,3.1)}
 if(t<.21){c.strokeStyle='#fff2c4';c.lineWidth=1.6;c.strokeRect(-4,-4,8,8)}
 c.restore()
 }

 }
 c.restore()
 if(victory>0){
 const h=Math.min(1,(1.35-victory)*2.5)*height*.064
 c.fillStyle='#09060d';c.fillRect(0,0,width,h);c.fillRect(0,height-h,width,h)
 if(me.kills===killLimit(mode)&&me.deaths===0){
 c.strokeStyle='#ffd184';c.lineWidth=2;c.strokeRect(0,h,width,height-2*h)
 }
 }
 if(veil>0||victory>0||done){
 c.fillStyle='rgba(10,4,13,'+Math.max(veil,done?.52:victory>0?.52*clamp(1-victory,0,1):0)+')'
 c.fillRect(0,0,width,height)
 }
}
// The preview and HUD use the same shape in CSS pixels.
const sightKeys=['shape','tint','radius','weight','outline']
let sight
function reticle(ctx){
 const {shape,tint,radius:r,weight:w,outline}=sight
 ctx.save()
 for(let k=outline?1:0;k>=0;k--){
 ctx.fillStyle=ctx.strokeStyle=k?'#07090bcc':tint
 ctx.lineWidth=w+2*k
 if(shape.startsWith('Ring')){
 ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke()
 }
 if(shape==='Cross'){
 ctx.beginPath()
 for(let i=0;i<4;i++){ctx.rotate(pi/2);ctx.moveTo(3-k,0);ctx.lineTo(3+2*r+k,0)}
 ctx.stroke()
 }
 if(shape==='Dot'||shape==='Ring + dot'){
 ctx.beginPath();ctx.arc(0,0,(shape==='Dot'?r:w*.55)+k,0,TAU);ctx.fill()
 }
 }
 ctx.restore()
}
function updateSight(){
 sight={shape:$('shape').value,tint:$('tint').value,radius:+$('radius').value,weight:+$('weight').value,outline:$('outline').checked}
 const canvas=$('aimPreview'),ctx=canvas.getContext('2d')
 canvas.width=2*(canvas.clientWidth||300)
 ctx.setTransform(2,0,0,2,canvas.width/2,82);reticle(ctx)
 try{localStorage.setItem('vesper.sight',JSON.stringify(sight))}catch{}
}
try{
 const data=JSON.parse(localStorage.getItem('vesper.sight'))
 if(data)for(const key of sightKeys){
 if(key==='outline')$(key).checked=!!data[key]
 else if(key!=='shape'||Array.from($('shape').options).some(o=>o.value===data.shape))$(key).value=data[key]
 }
}catch{}
$('customize').onclick=()=>{$('sliders').hidden=true;$('sight').hidden=false;updateSight()}
$('resetSight').onclick=()=>{
 for(const key of sightKeys){
 const input=$(key)
 if(key==='shape')input.selectedIndex=0
 else if(key==='outline')input.checked=true
 else input.value=input.defaultValue
 input.dispatchEvent(new Event('input'))
 }
}
for(const key of sightKeys)$(key).addEventListener('input',updateSight)
addEventListener('resize',()=>{if(!$('sight').hidden)updateSight()})
updateSight()
// Choose a shared percent grid. Sensitivity always uses whole units.
let gridStep=1
for(let id of ['sense','fx','music','res','radius','weight']){
 const units=['sense','radius','weight'].includes(id)
 const bar=$(id),row=bar.parentElement,label=row.firstChild.textContent
 bar.setAttribute('aria-label',label)
 const out=document.createElement('output')
 function change(dir){
 let step=units?1:gridStep
 bar.value=+bar.value+dir*step
 bar.dispatchEvent(new Event('input'));bar.dispatchEvent(new Event('change'))
 }
 bar.addEventListener('keydown',e=>{
 if(e.key.startsWith('Arrow')){
 e.preventDefault();change(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)
 }
 })
 bar.addEventListener('pointerdown',()=>{bar.step=units?1:gridStep;paint();window.addEventListener('pointerup',()=>{bar.step=1;bar.dispatchEvent(new Event('input'));bar.dispatchEvent(new Event('change'))},{once:true})})
 bar.addEventListener('lostpointercapture',()=>{bar.step=1})
 function paint(){
 let ratio=(bar.value-bar.min)/(bar.max-bar.min)
 bar.style.setProperty('--fill',ratio*100+'%')
 out.value=bar.value+(units?'':'%')
 }
 function arrow(dir){
 let b=document.createElement('button')
 b.textContent=dir<0?'‹':'›';b.setAttribute('aria-label',(dir<0?'Decrease ':'Increase ')+label)
 b.onclick=()=>change(dir)
 return b
 }
 bar.before(arrow(-1));bar.after(arrow(1),out)
 bar.addEventListener('input',paint);paint()
}
for(let b of document.querySelectorAll('#steps button')){
 b.onclick=()=>{
 for(let q of b.parentNode.children)q.setAttribute('aria-pressed',q===b)
 gridStep=+b.value
 }
}
function panel(name){
 $('options').hidden=false
 for(const id of ['guide','sliders','sight','armoury'])$(id).hidden=id!==name
}
$('controls').onclick=()=>panel('guide')
$('settings').onclick=()=>panel('sliders')
const shelfNames={trail:'Bolt trail',finish:'Crossbow finish',death:'Kill effect'}
const swatches={trail:'#ff9e32',finish:'#8a4a2c',death:'#c3152f'}
const showcase=previewer($('showcase').querySelector('canvas'),bow,()=>bots[0].model)
const browsing=()=>!running&&!$('options').hidden&&!$('armoury').hidden&&!menu.classList.contains('away')
function showItem(kind,item){
 $('showcase').querySelector('figcaption').textContent=item.name+'   ·   '+shelfNames[kind]
 showcase.show(kind,item,browsing,()=>bow.finish(choice('finish')))
}
function paintArmoury(){
 const rows=[]
 for(const [kind,items] of Object.entries(shelves)){
 const title=document.createElement('h2'),shelf=document.createElement('div')
 title.textContent=shelfNames[kind];shelf.className='shelf'
 items.forEach((item,i)=>{
 const b=document.createElement('button')
 b.style.setProperty('--swatch',item.color?'#'+item.color.toString(16).padStart(6,'0'):swatches[kind])
 b.setAttribute('aria-pressed',choice(kind)===item)
 b.append(item.name)
 b.onpointerenter=b.onfocus=()=>showItem(kind,item)
 b.onclick=()=>{equip(kind,i);bow.finish(choice('finish'));paintArmoury();$('shelves').querySelectorAll('.shelf')[Object.keys(shelves).indexOf(kind)].children[i].focus()}
 shelf.append(b)
 })
 rows.push(title,shelf)
 }
 $('shelves').replaceChildren(...rows)
}
$('openArmoury').onclick=()=>{paintArmoury();panel('armoury');$('options').scrollTop=0;showItem('trail',choice('trail'))}
bow.finish(choice('finish'))
$('back').onclick=()=>{if(!$('sight').hidden)panel('sliders');else $('options').hidden=true}
$('res').onchange=()=>{quality=+$('res').value/100;resize()}
$('home').onclick=()=>{privateMatch=false;$('privatePanel').hidden=true;setupPending=true;net.close();online=duel=false;names[1]='Maw';notice='';reset();$('home').hidden=true;$('find').hidden=false;play.textContent='Play with bots';$('options').hidden=true;render()}
function showResults(on){
 $('results').classList.toggle('show',on)
 menu.classList.toggle('away',on)
}
import {modeButton} from './modeButton'
let practiceMode='duel'
const mapPicker=$('mapPicker')
function select(button){
 for(const item of button.parentElement.children)item.setAttribute('aria-pressed',item===button)
}
for(const value of ['duel','deathmatch']){
 const b=modeButton(value)
 b.onclick=()=>{practiceMode=value;select(b)}
 $('modePicker').append(b)
 $('queues').append(modeButton(value))
}
select($('modePicker').firstElementChild)
for(const [id,map] of arenas.entries()){
 const button=document.createElement('button'),image=new Image()
 image.alt='';image.src=window.arenaImages[id]
 button.append(image,map.name)
 button.onclick=()=>{practice=id;select(button)}
 mapPicker.append(button)
}
function paintSetup(){select(mapPicker.children[practice])}
$('cancelBot').onclick=()=>$('setup').hidden=true
$('fight').onclick=()=>{
 $('setup').hidden=true;setupPending=false;online=false;mode=practiceMode;loadMap(practice);reset();play.click()
}
function leaveRoom(message=''){
 if(document.pointerLockElement===hud)document.exitPointerLock()
 if(running)pause()
 clearInterval(voteClock);showResults(false);$('home').click()
 $('note').textContent=message
}
function roomMenu(host){
 $('privatePanel').hidden=false;$('hostModes').hidden=!host;$('joinForm').hidden=host
 $('copyCode').hidden=$('enterRoom').hidden=true
 $('roomStatus').textContent=''
 if(!host){$('roomKey').value='';$('roomKey').focus()}
}
function requestRoom(request){
 privateMatch=true
 $('hostModes').hidden=$('joinForm').hidden=true
 $('roomStatus').textContent='Connecting'
 net.connect(active,'duel',null,request)
}
$('host').onclick=()=>roomMenu(true)
$('join').onclick=()=>roomMenu(false)
for(const value of ['duel','deathmatch']){
 const button=modeButton(value)
 button.onclick=()=>requestRoom({op:'host',mode:value,map:winner([])})
 $('hostModes').append(button)
}
$('joinForm').onsubmit=e=>{
 e.preventDefault()
 const code=$('roomKey').value.trim().toUpperCase()
 if(!/^[A-HJ-NP-Z2-9]{6}$/.test(code)){$('roomStatus').textContent='Invalid code';return}
 requestRoom({op:'enter',code})
}
$('copyCode').onclick=async()=>{
 try{await navigator.clipboard.writeText($('copyCode').textContent);$('roomStatus').textContent='Copied'}
 catch{const r=document.createRange();r.selectNodeContents($('copyCode'));getSelection().removeAllRanges();getSelection().addRange(r)}
}
$('cancelRoom').onclick=()=>leaveRoom()
$('enterRoom').onclick=()=>{online=true;setupPending=false;play.click()}
$('find').onclick=()=>$('search').hidden=false
$('cancelSearch').onclick=()=>$('search').hidden=true
for(const option of $('search').querySelectorAll('[data-mode]'))option.onclick=()=>{
 $('search').hidden=true
 searchMode=option.dataset.mode
 mode=searchMode==='any'?'duel':searchMode
 setupPending=false;online=true;loadMap(winner([]));reset();play.click()
}
let chosen=null,myVote=null,voteClock
const voteButtons=arenas.map((m,i)=>{
 const b=document.createElement('button')
 b.style.setProperty('--picture','url('+window.arenaImages[i]+')')
 b.innerHTML='<span>'+m.name+'</span><small></small>'
 b.onclick=()=>{
 if(validMap(chosen)&&online&&net.ballot)return
 myVote=i
 if(online&&net.ballot)net.send({op:'vote',map:i})
 else{setWinner(i,[i]);if(!online)enterNext()}
 }
 $('ballot').append(b);return b
})
function paintVote(votes){
 for(const [i,b] of voteButtons.entries()){
 b.setAttribute('aria-pressed',i===myVote)
 b.classList.toggle('winner',i===chosen)
 b.querySelector('small').textContent='◆'.repeat(votes.filter(n=>n===i).length)
 }
}
function beginVote(until,exclude=active){
 voteButtons.forEach((button,id)=>{button.hidden=id===exclude})
 clearInterval(voteClock)
 chosen=myVote=null;paintVote([])
 $('voteTitle').textContent='Vote for the next arena'
 if(online)countdown(until??performance.now()+16000)
 $('rematch').hidden=true
}
function countdown(until){
 if(!Number.isFinite(until))return
 clearInterval(voteClock)
 let last
 function refresh(){
 const left=Math.max(0,Math.ceil((until-performance.now())/1000))
 if(left!==last)$('voteTitle').textContent='Vote for the next arena   ·   '+left
 last=left
 if(!left)clearInterval(voteClock)
 }
 voteClock=setInterval(refresh,80);refresh()
}
function setWinner(map,votes){
 clearInterval(voteClock)
 chosen=map;paintVote(votes)
 $('voteTitle').textContent='Next   ·   '+arenas[map].name
 // Only a departed rival leaves something to click.
 $('rematch').hidden=!online||net.ballot
}
let entering=false
function loadNext(){
 duel=false;names[1]='Maw'
 if(validMap(chosen)){loadMap(chosen);if(!online)practice=chosen}
 reset()
}
// finish() releases the pointer from script, so browsers normally allow it to
// be captured again without a click.
async function enterNext(){
 if(!done)finish()
 entering=true
 try{$('note').textContent='';start();await hud.requestPointerLock()}catch{enterUnlocked()}
}
// Capture can still be refused, for example in an unfocused tab. Join anyway
// behind the menu instead of holding up the rival.
function enterUnlocked(){
 if(!entering)return
 entering=false
 if(!done)return
 loadNext();stop()
 if(net.ballot)net.send({op:'ready'})
 showResults(false)
 $('find').hidden=true;$('home').hidden=false;play.textContent='Resume'
 $('note').textContent='Click Resume to capture the mouse.'
}
$('rematch').onclick=()=>{if(validMap(chosen))play.click()}
$('return').onclick=()=>{clearInterval(voteClock);showResults(false);$('home').click()}
function pause(){
 closeChat()
 // Leaving a replay goes straight to the results.
 if(replay){finish();return}
 if(done){running=false;keys={};stop(true);draw();showResults(true);return}
 if(!duel&&!privateMatch)net.close()
 $('find').hidden=true;$('home').hidden=false;running=false;keys={};stop(done);menu.classList.remove('away');play.textContent=done?'Rematch':'Resume';draw()}
play.onclick=async()=>{
 if(setupPending){paintSetup();$('setup').hidden=false;return}
 try{$('note').textContent='';start();await hud.requestPointerLock()}catch(e){stop();$('note').textContent='Wait a moment, then click again.'}}
// A submitted draw can still be compiling or uploading on the GPU. Poll a
// fence between frames while the menu is up, never block the main thread.
let lockGeneration=0
async function prepareArena(){
 const world=worlds[active]
 if(world.primed)return
 // Start the existing fade while the GPU catches up. Seed the mixer and
 // HUD before taking inputs so neither pays its first-use cost on a shot.
 const intro=!menu.classList.contains('away')
 menu.classList.add('away');$('results').classList.remove('show')
 const transition=intro&&menu.getAnimations().find(a=>a.transitionProperty==='opacity')
 listen(age,me,nearestBot())
 render();draw(true)
 const gpu=gl.getContext(),fence=gpu.fenceSync(gpu.SYNC_GPU_COMMANDS_COMPLETE,0)
 gpu.flush()
 const deadline=performance.now()+500
 try{
 do{
 await new Promise(requestAnimationFrame)
 }while(fence&&performance.now()<deadline&&gpu.clientWaitSync(fence,0,0)===gpu.TIMEOUT_EXPIRED)
 }finally{if(fence)gpu.deleteSync(fence)}
 // Present actual frames as well as waiting for submitted GL commands.
 // A fence alone says nothing about first-use compositor work.
 let previous=performance.now(),stable=0
 while((stable<3||transition?.playState==='running')&&performance.now()<deadline&&document.pointerLockElement===hud){
 render();draw(true)
 const now=await new Promise(requestAnimationFrame)
 stable=now>previous&&now-previous<22?stable+1:0
 previous=now
 }
 world.primed=true
}
document.addEventListener('pointerlockchange',async()=>{
 const generation=++lockGeneration
 if(document.pointerLockElement===hud){
 entering=false
 if(done)loadNext()
 await prepareArena()
 if(generation!==lockGeneration||document.pointerLockElement!==hud)return
 if(online&&!duel){
 if(net.ballot)net.send({op:'ready'})
 else if(privateMatch){
 $('privatePanel').hidden=true
 net.status='Waiting for rival'
 net.send({op:'enterReady'})
 }
 else net.connect(active,searchMode)
 }
 $('find').hidden=true
 running=true;menu.classList.add('away');$('results').classList.remove('show');last=performance.now()
 }else if(running||!setupPending)pause()
})
document.addEventListener('pointerlockerror',()=>{if(entering){enterUnlocked();return}stop();$('note').textContent='Click again to capture the mouse.'})
addEventListener('blur',()=>{if(running){pause();document.exitPointerLock()}})
addEventListener('contextmenu',e=>e.preventDefault())
const chat=$('chat'),feed=$('feed')
function closeChat(){chat.value='';chat.hidden=true;chat.blur()}
function showChat(m){
 const line=document.createElement('div'),who=document.createElement('b')
 who.textContent=m.id===net.id?'You  ':'Rival  '
 line.append(who,document.createTextNode(m.text))
 feed.append(line);if(feed.childElementCount>4)feed.firstChild.remove()
 setTimeout(()=>line.remove(),6700)
}
addEventListener('mousemove',e=>{if(chat.hidden&&running&&!victory&&!me.dead){
 let gain=.00072*2**((+$('sense').value-16)/5)*(zoom?Math.tan(zoomFov()*pi/360)/baseHalfFov:1);yaw-=e.movementX*gain;pitch=clamp(pitch-e.movementY*gain,-1.55,1.55)
}})
addEventListener('keydown',e=>{
 if(e.isComposing)return
 if(e.target===$('roomKey'))return
 if(chat.hidden&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
 if(e.code==='KeyM')toggle()
 if(e.code==='KeyN')$('nextTrack').click()
 }
 if(!running)return
 if(!chat.hidden){
 if(e.code==='Escape'){e.preventDefault();closeChat()}
 if(e.key==='Enter'&&!e.repeat){
 e.preventDefault()
 const text=chat.value.trim()
 if(text&&duel&&net.live)net.send({op:'chat',text})
 closeChat()
 }
 return
 }
 if(e.repeat)return
 if(replay){if(['Space','Enter'].includes(e.code)&&replay.t>drawTime)finish();return}
 if(e.key==='Enter'&&duel&&net.live&&!victory){
 e.preventDefault();keys={};fire=boost=jump=0;chat.hidden=false;chat.focus({preventScroll:true});return
 }
 if(e.code==='ShiftLeft')zoomAt=age
 if(e.code==='KeyF'&&!me.dead&&!victory&&!flourish){styleId=spins[manual++%spins.length];flourish=tossDuration}
 if(e.code==='Space'&&me.dead){requestRespawn();return}
 keys[e.code]=true
 if(e.code==='Space'){jump=.14;pressJump(me)}
 
 if(e.code==='KeyR'&&!privateMatch&&!duel&&!victory&&!restart)restart=.15

})
addEventListener('keyup',e=>keys[e.code]=false)
function requestRespawn(){
 if(running&&!victory&&!spawnPending&&me.dead===.001&&!rebirth){keys.Space=false;rebirth=.18}
}
addEventListener('mousedown',e=>{
 if(replay){if(running&&replay.t>drawTime)finish();return}
 if(!chat.hidden){e.preventDefault();return}
 if(me.dead&&e.button===0){requestRespawn();return}
 if(running&&(!privateMatch||duel)&&!victory&&!me.dead&&(!duel||net.elapsed()>=0)){if(e.button===0&&!restart){
 // Use the current view before another movement step. Buffer only during reload.
 if(me.cd<=0){camera();shoot(me,cam.position.clone(),cam.getWorldDirection(V()))}
 else fire=.11
 }if(e.button===2)boost=.13}})
const inspecting=location.hash==='#inspect'
// Lower the 3D pixel budget only under sustained pressure. Keep the HUD
// native and avoid resizing the back buffer back and forth during a duel.
let last=performance.now()
function pace(dt){
 if(dt<=0||dt>=.095||age<1.2||victory||replay||me.dead)return
 elapsedWindow+=dt;framesSeen++
 if(dt>.018)slow++
 if(elapsedWindow<2.4)return
 if(slow>framesSeen*.28&&quality*budget>.55){
 budget=Math.max(.55/quality,budget*.88)
 gl.setPixelRatio(Math.min(ratio,Math.sqrt(2073600/(width*height)))*quality*budget)
 }
 elapsedWindow=slow=framesSeen=0
}
function loop(now){
 let dt=clamp((now-last)/1000,0,.1);last=now
 if(running){
 const frameTime=dt
 pace(dt)
 if(inspecting){frames.push(Math.round(dt*1000));if(frames.length>600)frames.shift()}
 while(dt>1e-8&&running){let s=Math.min(dt,1/120);tick(s);dt-=s}
 if(duel&&net.live)net.sync(me,bots[0],yaw,now)
 lowFX=particles(replay?frameTime*.36:frameTime,nearestBot())
 if(running&&!replay)listen(age,me,nearestBot())
 render()
 }
 requestAnimationFrame(loop)
}
primeIcons();reset();resize()
 // Prime the blast, beams, marks and world materials before the first click.
 explode(V(0,1,12),0);trace(V(0,1,19),V(1,1,11),true);shatter(V(0,1,13),false)
 lodge(V(0,2,16),V(0,-1,0))
 const warm={point:V(0,.05,16),normal:V(0,1,0),kind:'stone'}
 impact(warm,false);burst(V(0,1,16),warm.normal,false,false,false)
 wave(warm.point,2,0xffad70,true)
 splatter(V(0,1,16),V(0,-1,0))
 animate(.04)
 particles(.001,bots[0]);kick=1;render();kick=0;animate(10);clean();resetFX();render()
 addEventListener('resize',resize);requestAnimationFrame(loop)
if(location.hash==='#inspect')window.inspectGame={
 preview:()=>showcase.state(),
 state:()=>({replay:replay&&{t:replay.t,hit:replay.hit,killer:replay.killer,victim:replay.victim,length:replay.length},mode,searchMode,map:active,chosen,bot:duel?null:bots[0].brain.info(),styleId,lowFX,bowPose:[...bow.g.position.toArray(),...bow.g.quaternion.toArray()],flourish,airUntil,online,duel,status:net.status,rtt:net.rtt,buffer:net.jitter,coast:net.coast,gaps:net.gaps,received:net.received,id:net.id,age,done,streak,remaining,banner,awards,collection:[...collection],zoom,blood:bloodVertices(),bolts:count(),frames,events,running,yaw,pitch,actors:actors.map(a=>({p:a.p.toArray(),v:a.v.toArray(),ground:a.ground,dead:a.dead,safe:a.safe,shots:a.shots,kills:a.kills,deaths:a.deaths})),calls:gl.info.render.calls}),
 advance:s=>{for(let i=0;i<s*120&&running;i++)tick(1/120);render()}
}
