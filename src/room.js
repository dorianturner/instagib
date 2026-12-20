// Environmental mix. Update controls at 30 Hz and ramp on the audio clock.
import {V,clamp,cam,arenaId} from './world'
import {wall} from './motion'
let ac,buf,out,bed,send,delay,feedback,filter,room=-1,last=-1,next=0,pass=0,turn=0,previous=0
const loops=new Map(),dir=V(),source=V(),right=V(),side=V()
const feet=[{},{}]
export function acoustics(context,buffers,bus){
 ac=context;buf=buffers;out=bus
 bed=ac.createGain();bed.connect(out)
 send=ac.createGain();delay=ac.createDelay(.25);feedback=ac.createGain()
 filter=ac.createBiquadFilter();filter.frequency.value=2900
 send.connect(delay).connect(filter).connect(out)
 filter.connect(feedback).connect(delay)
 send.gain.value=.18
}
export function echo(node){node.connect(send)}
export function hush(){
 const now=ac.currentTime,g=bed.gain
 g.cancelScheduledValues(now);g.setTargetAtTime(.19,now,.024);g.setTargetAtTime(1,now+.24,.21)
}
export function silence(){
 for(const loop of loops.values())loop.src.stop()
 loops.clear();room=last=-1
}
// Blend the tail into the start once so arbitrary MP3 loop points never click.
const joined=new WeakSet()
function seamless(buffer){
 if(joined.has(buffer))return
 const n=Math.floor(buffer.sampleRate*.09),offset=buffer.length-n
 for(let k=0;k<buffer.numberOfChannels;k++){
 const pcm=buffer.getChannelData(k)
 for(let j=0;j<n;j++)pcm[j+offset]+=(pcm[j]-pcm[j+offset])*j/n
 }
 joined.add(buffer)
}
function layer(key,volume,rate,pan=0){
 if(!buf[key])return
 let l=loops.get(key)
 if(!l){
 const src=ac.createBufferSource(),gain=ac.createGain(),p=ac.createStereoPanner()
 seamless(buf[key]);src.buffer=buf[key];src.loop=true;src.loopStart=.09;gain.gain.value=0
 src.connect(p).connect(gain).connect(bed);src.start(0,Math.random()*src.buffer.duration)
 l={src,gain,p};loops.set(key,l)
 }
 const now=ac.currentTime
 l.gain.gain.setTargetAtTime(volume,now,.09)
 l.p.pan.setTargetAtTime(pan,now,.06)
 l.src.playbackRate.setTargetAtTime(rate,now,.11)
}
function cue(key,volume,rate,pan=0,wait=0,bus=bed,cut=0){
 if(!buf[key]||volume<.002)return
 const src=ac.createBufferSource(),gain=ac.createGain(),p=ac.createStereoPanner()
 src.buffer=buf[key];src.playbackRate.value=rate;gain.gain.value=volume;p.pan.value=pan
 src.connect(p).connect(gain)
 if(cut){
 const lp=ac.createBiquadFilter();lp.frequency.value=cut
 gain.connect(lp).connect(bus)
 }else gain.connect(bus)
 if(bus===out&&!cut)echo(gain)
 src.start(ac.currentTime+wait)
}
function bearing(p){
 dir.subVectors(p,cam.position).normalize()
 return clamp(dir.dot(right),-.95,.95)
}
export function reflection(){
 right.setFromMatrixColumn(cam.matrixWorld,0)
 const a=wall(cam.position,right),b=wall(cam.position,side.copy(right).negate())
 const r=Math.min(a,b)
 if(r<12)cue('longbow',.15/(1+r*.24),.95,a<b?.64:-.64,.014+r*.0058,out,3300)
}
export function remoteShot(p){
 right.setFromMatrixColumn(cam.matrixWorld,0)
 const pan=bearing(p),r=cam.position.distanceTo(p),blocked=wall(cam.position,dir)<r-.4
 const gain=(blocked?.24:.48)/(1+r*.022)
 cue('longbow',gain,1,pan,0,out,blocked?980:0)
 cue('heavy',gain*.56,1.12,pan,.002,out,blocked?980:0)
}
export function water(p){
 if(arenaId.value!==2||p.y>.2)return false
 const k=p.x<0?-1:1
 return (p.x-16*k)**2+(p.z-6*k)**2<32.49
}
export function strike(p,wet){
 const pan=bearing(p),volume=.36/(1+p.distanceTo(cam.position)*.09)
 cue(wet?'splash':'impactMining',volume,.8+Math.random()*.4,pan,.03,out)
}
export function release(p){
 hush()
 const pan=bearing(p)
 cue('impactPunch_heavy',.72,.51,0,.008,out)
 cue('dash',1.3,.38,pan,.12,out)
 cue('cloth_2',.44,.32,-pan,.2,out,1450)
}
function stride(actor,index,dt,t){
 const f=feet[index],v=actor.v
 if(actor.dead){f.ground=undefined;f.distance=0;return}
 const speed=Math.hypot(v.x,v.z)
 if(actor.ground)f.distance+=speed*dt
 const land=actor.ground&&f.ground===false
 const leap=!actor.ground&&f.ground===true&&v.y>4
 const step=actor.ground&&f.distance>Math.max(2.6,speed*.21)
 f.ground=actor.ground
 if(!land&&!step&&!leap)return
 f.distance=0
 source.copy(actor.p);source.y+=.55
 const pan=index?bearing(source):0,r=index?cam.position.distanceTo(source):0
 if(r>34)return
 const hidden=index&&wall(cam.position,dir)<r-.4
 const g=index?(hidden?.28:.79)/(1+.093*r):.33
 const wet=water(actor.p),iron=room===1&&actor.p.y>.5
 const pitch=.91+.16*Math.random()
 if(land||leap)cue('mail',g*.62,pitch,pan,.032,out)
 if(land){
 cue('impactMining',g*.63,.91,pan,.076,out)
 if(index)cue('impactSoft_heavy',g,1,pan,0,out)
 }
 if(step||wet||index&&leap){
 cue(wet?'splash':iron?'metal_press':'footstep_concrete',g*(iron?.57:1),pitch*(room===2?1.13:.93),pan,0,out,hidden?1150:0)
 }
}
export function listen(t,me,foe){
 if(ac.state!=='running'||t>=last&&t-last<.033)return
 const id=arenaId.value
 if(t<last||room!==id){
 silence();room=id;last=t;next=t+3;pass=turn=previous=0
 for(const f of feet){f.distance=0;f.ground=undefined}
 delay.delayTime.value=[.119,.078,.057][id]
 feedback.gain.value=[.53,.42,.26][id]
 filter.frequency.value=[3050,3900,2350][id]
 }
 const dt=Math.min(.1,t-last),phase=t%56,old=last%56
 last=t;right.setFromMatrixColumn(cam.matrixWorld,0)
 const p=me.p,v=me.v,s=me.dead?0:v.length(),rush=clamp((s-5)/24,0,1)
 const drift=Math.sin(t*.46),height=clamp(p.y/21,0,1)
 layer('draft',.19+height*.15+rush*(me.ground?.32:.86),.49+.68*rush+.05*drift,.16*drift)
 if(id===1){
 const r=Math.hypot(p.x,p.z),hot=1/(1+.24*Math.abs(r-7))
 layer('furnace',.074+.19*hot,.73+.04*drift,bearing(source.set(0,2,0))*.75)
 }else if(id===2){
 const k=p.x<0?-1:1
 source.set(16*k,0,6*k)
 layer('stream',.62/(1+.15*p.distanceTo(source)),.88,bearing(source))
 layer('rain',Math.abs(p.x)<4&&Math.abs(p.z)<5&&p.y<8?.19:.56,.96)
 }else{
 layer('furnace',.035+.024*drift,.38,.35*drift)
 layer('rain',.13+.04*drift,.47,-.3*drift)
 }
 if((old<12.58&&phase>=12.58)||(old<38.18&&phase>=38.18)){
 const pan=phase<20?-.54:.53
 if(id===1){cue('furnace',.22,1.7,pan);cue('dash',1.6,.54,pan)}
 else{cue('thunder',id===2?.32:.22,.93,pan);cue('impactMining',.12,.64,-pan,.54)}
 }
 if(t>=next){
 next=t+4+Math.random()*6
 const pan=Math.random()*1.6-.8
 if(id===2)cue('drip',.52,.65+Math.random()*.52,pan)
 else if(id===1){cue('mail',.35,.53,pan);cue('dash',1.4,.4,pan,.26)}
 else{cue('metal_press',.13,.45,pan);cue('mail',.19,.39,pan,.11);cue('cloth_2',.34,.36,pan,.1)}
 }
 stride(me,0,dt,t);stride(foe,1,dt,t)
 const lateral=v.dot(right)
 if(!me.dead&&t>turn&&Math.abs(lateral-previous)>2.5){
 cue('cloth_2',.39,1.07,Math.sign(lateral)*.26);turn=t+.36
 }
 previous=lateral
 if(t>pass&&s>12&&v.x*v.x+v.z*v.z>36){
 side.set(-v.z,0,v.x).normalize()
 for(const k of [-1,1]){
 if(wall(cam.position,side.multiplyScalar(k))<1.75){
 cue('dash',.85,.85+ rush*.32,side.dot(right));pass=t+.53;break
 }
 side.multiplyScalar(k)
 }
 }
}
