import * as T from 'three'
import {V,scene,clamp,TAU} from './world'
import {castStone} from './surface'
import {wave} from './actors'

// Emit into one circular GPU buffer. No per-particle objects or frame uploads.
const capacity=2048,geo=new T.BufferGeometry(),clock={value:0},rng=Math.random
const store=new T.InterleavedBuffer(new Float32Array(capacity*12),12).setUsage(T.DynamicDrawUsage)
for(const [name,n,i] of [['position',3,0],['vel',3,3],['tint',3,6],['born',1,9],['size',1,10],['gravity',1,11]])
 geo.setAttribute(name,new T.InterleavedBufferAttribute(store,n,i))
const dust=new T.Points(geo,new T.ShaderMaterial({
 transparent:true,depthWrite:false,uniforms:{clock},
 vertexShader:`attribute vec3 vel,tint;attribute float born,size,gravity;
 uniform float clock;varying vec4 paint;
 void main(){
 float t=clock-born;
 float life=size<0.?.46:.26+.36*fract(abs(size)*.31);
 if(t<0.||t>life||size==0.){gl_Position=vec4(2.,0.,0.,1.);gl_PointSize=1.;return;}
 vec3 p=position+vel*t*(1.-.54*t);p.y-=gravity*t*t;
 vec4 v=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp(abs(size)*(1.+(size<0.?t*3.:0.))/max(1.,-v.z),1.,42.);
 paint=vec4(tint,(1.-t/life)*(size<0.?.19:1.));}`,
 fragmentShader:`varying vec4 paint;void main(){float k=length(gl_PointCoord-.5);
 gl_FragColor=vec4(paint.rgb,paint.a*(1.-smoothstep(.14,.5,k)));}`
}))
scene.add(dust);dust.visible=dust.frustumCulled=false
let cursor=0,until=0,pressure=0,low=false,trail=0
const col=new T.Color(),q=V(),v=V(),normal=V(),axis=V(),up=V(0,1,0)
function emit(p,d,color,size,gravity=0,delay=0){
 col.setHex(color,T.LinearSRGBColorSpace)
 const a=store.array,i=cursor*12
 p.toArray(a,i);d.toArray(a,i+3);col.toArray(a,i+6)
 a[i+9]=clock.value+delay;a[i+10]=size;a[i+11]=gravity
 cursor=(cursor+1)%capacity
 until=clock.value+.85;dust.visible=true
}
// Publish wrapped writes in at most two ranges per frame.
let dirty=0
function publish(){
 if(dirty===cursor)return
 if(cursor<dirty)store.addUpdateRange(dirty*12,(capacity-dirty)*12)
 if(cursor)store.addUpdateRange(cursor<dirty?0:dirty*12,(cursor<dirty?cursor:cursor-dirty)*12)
 store.needsUpdate=true;dirty=cursor
}
export function wake(a,b,head,streak,perfect){
 axis.subVectors(b,a)
 const len=axis.length()
 if(len<.01)return
 axis.normalize()
 normal.crossVectors(axis,Math.abs(axis.y)>.96?q.set(1,0,0):up).normalize()
 const n=Math.min(low?40:118,Math.ceil(len*4))
 for(let i=1;i<=n;i++){
 const f=i/n
 v.copy(normal).applyAxisAngle(axis,f*len*3.5)
 q.lerpVectors(a,b,f).addScaledVector(v,.052)
 v.multiplyScalar(.18+rng()*.57).addScaledVector(axis,rng()*2.5)
 v.y+=.2
 if(i%4===0)emit(q,v,0xc3b6b0,-68)
 else emit(q,v,head?0xff284b:perfect?0xffffff:streak>=5?0xff7244:0xffc176,8+rng()*22)
 }
}
const palettes={
 glass:[0x77eaff,0xf4c46f,0xdb547f,0xc2a4ff],
 metal:[0xff9a31,0xffefab,0xff6542],
 stone:[0xafa59b,0x87838a,0x625861],
 wood:[0x824327,0xc38952,0xe1b886],
 water:[0x84efed,0xaddcff,0x43a9b0],
 blood:[0x9e001c,0x580619,0xb41322]
}
export function impact(h,bloody){
 if(!h)return
 const p=h.point,n=h.normal,kind=bloody?'blood':h.kind||'stone',colors=palettes[kind]
 scatter(h,kind)
 const count=low?12:kind==='metal'?55:30
 if(kind==='water'){
 wave(p,1.44,0x89f3ff,true);wave(p,.72,0xc2fbff,true)
 }
 for(let i=0;i<count;i++){
 v.randomDirection()
 if(v.dot(n)<0)v.reflect(n)
 v.multiplyScalar(1+rng()*(kind==='metal'?15:5)).addScaledVector(n,1)
 if(kind==='water')v.set(Math.sin(TAU*i/count)*2,3+rng()*2,Math.cos(TAU*i/count)*2)
 emit(p,v,colors[i%colors.length],kind==='stone'&&i%4===0?-85:12+rng()*36,10)
 }
}
export function burst(p,d,head,lowHit,fast){
 const down=castStone(p,q.set(0,-1,0),30)
 for(let i=0;i<(low?70:220);i++){
 v.randomDirection().multiplyScalar(rng()*5).addScaledVector(d,rng()*(fast?18:10))
 if(lowHit)v.y-=5
 emit(p,v,i%3?0xa3051c:0x520418,i%6===0?-136:12+rng()*45,9,rng()*.15)
 }
 if(head)for(let i=0;i<64;i++){
 const a=i*TAU/64
 v.set(Math.sin(a),1+Math.abs(Math.cos(4*a))*2,Math.cos(a))
 emit(q.copy(p).addScaledVector(up,.74),v,0xff243d,48,3)
 }
 if(!down)return 0
 residue(down.point,down.normal,1.28,0)
 if(!low&&down.normal.y>.85){
 for(let j=0;j<4;j++){
 const theta=rng()*TAU
 for(let i=1;i<=5;i++){
 q.copy(down.point)
 q.x+=Math.cos(theta)*.19*i+d.x*i*.26
 q.z+=Math.sin(theta)*.19*i+d.z*i*.26
 residue(q,down.normal,.19-.018*i,.16+.055*i)
 }
 }
 }
 return down.point.y
}
export function accents(p,fast,streak,boost){
 for(let i=0;i<(boost?9:3);i++){
 q.copy(p);q.y+=rng()*.85
 v.randomDirection().multiplyScalar(.55);v.y+=.3
 emit(q,v,streak>=7?0xffdd94:boost?0xffac56:0xe87543,fast?20:12,1)
 }
}
export function foot(p){
 for(let i=0;i<(low?4:12);i++){
 v.randomDirection().multiplyScalar(1.8);v.y=Math.abs(v.y)
 emit(p,v,0xc4ae95,-41,2)
 }
}
const drops=Array.from({length:64},()=>({p:V(),n:V(),start:-10,width:0}))
let nextDrop=0
const blood=new T.InstancedMesh(new T.CircleGeometry(1,16),new T.MeshBasicMaterial({color:0x540518,transparent:true,opacity:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4}),drops.length)
blood.frustumCulled=false;blood.visible=false;scene.add(blood)
const stamp=new T.Object3D(),zAxis=V(0,0,1)
function residue(p,n,width,delay){
 const s=drops[nextDrop++%drops.length]
 s.p.copy(p);s.n.copy(n);s.width=width;s.start=clock.value+delay
}
export function runnels(h){
 if(!h||Math.abs(h.normal.y)>.1)return
 for(let i=0;i<4;i++){
 q.crossVectors(up,h.normal).multiplyScalar((rng()-.5)*1.15).add(h.point)
 residue(q,h.normal,.14+rng()*.39,rng()*.27)
 }
}
function pools(){
 let n=0
 for(const s of drops){
 const t=clock.value-s.start
 if(t<0||t>=3)continue
 const r=s.width*(1-Math.exp(-t*2.5))*Math.min(1,3-t)
 stamp.position.copy(s.p).addScaledVector(s.n,.005)
 stamp.quaternion.setFromUnitVectors(zAxis,s.n)
 if(s.n.y<.5){stamp.position.y-=r;stamp.scale.set(.019,r,1)}
 else stamp.scale.set(r,.67*r,1)
 stamp.updateMatrix();blood.setMatrixAt(n++,stamp.matrix)
 }
 blood.visible=!!n;blood.count=n;if(n){blood.instanceMatrix.addUpdateRange(0,n*16);blood.instanceMatrix.needsUpdate=true}else nextDrop=0
}
// Small bouncing fragments share a single draw. Estimate the landing plane
// once per impact, never cast hundreds of physics rays per frame.
const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),80)
shards.visible=shards.frustumCulled=false;scene.add(shards)
const debris=Array.from({length:80},()=>({p:V(),v:V(),life:0,c:new T.Color()}))
let next=0
function scatter(h,kind){
 if(low||kind==='water'||kind==='blood')return
 const colors=palettes[kind]
 const ground=castStone(q.copy(h.point).addScaledVector(h.normal,.05),v.set(0,-1,0),30)?.point.y??0
 for(let i=0;i<12;i++){
 const a=debris[next++%80]
 a.p.copy(h.point);a.v.randomDirection().multiplyScalar(4+rng()*3)
 if(a.v.dot(h.normal)<0)a.v.reflect(h.normal)
 a.life=.65+rng()*.54;a.spin=rng()*15;a.floor=ground;a.c.setHex(colors[i%colors.length])
 a.length=kind==='wood'?.2:kind==='metal'?.12:.076
 }
}
function tumble(dt){
 let n=0
 for(const a of debris){
 if(a.life<=0)continue
 a.life-=dt;a.v.y-=24*dt;a.p.addScaledVector(a.v,dt)
 if(a.p.y<a.floor){a.p.y=a.floor+.01;a.v.y*=-.34;a.v.x*=.72;a.v.z*=.72}
 stamp.position.copy(a.p);stamp.rotation.set(a.spin*a.life,1,a.spin*a.life*.8)
 stamp.scale.set(.029,a.length,.02).multiplyScalar(clamp(a.life*4,0,1))
 stamp.updateMatrix();shards.setMatrixAt(n,stamp.matrix);shards.setColorAt(n++,a.c)
 }
 shards.visible=!!n;shards.count=n
 if(n){
 shards.instanceMatrix.addUpdateRange(0,n*16);shards.instanceColor.addUpdateRange(0,n*3)
 shards.instanceMatrix.needsUpdate=shards.instanceColor.needsUpdate=true
 }else next=0
}
// Retain the inbound heading through the low-speed portion of a reversal.
const prev=V(),inbound=V()
let hotUntil=0,turnReady=0,headingUntil=0
function motionCues(foe,s){
 const now=clock.value,{p,v:velocity}=foe
 const planar=velocity.x**2+velocity.z**2
 if(!foe.ground&&s>31&&velocity.distanceToSquared(prev)>64&&now>hotUntil)
 hotUntil=now+.24
 if(planar>16&&headingUntil>now&&now>turnReady&&
    velocity.x*inbound.x+velocity.z*inbound.z<-.7*Math.sqrt(planar)){
 turnReady=now+.32;headingUntil=0
 q.copy(p);q.y+=.32
 for(let i=0;i<(low?4:12);i++){
 v.randomDirection().multiplyScalar(2.4);v.y=Math.abs(v.y)+.65
 emit(q,v,i%3?0xff5724:0xffbc43,32.5,5)
 }
 }
 if(planar>81){
 inbound.set(velocity.x,0,velocity.z).normalize()
 headingUntil=now+.29
 }
 if(now<hotUntil&&trail<=0){
 for(let i=0;i<(low?2:6);i++){
 q.copy(p).addScaledVector(velocity,-.016-i*.003)
 q.y+=.53+rng()*.32
 v.randomDirection().multiplyScalar(.68)
 emit(q,v,i%3?0xd30024:0xff1838,48.5,1.6)
 }
 trail=low?.044:.019
 }
}
let ground=false,speed=0
export function particles(dt,foe){
 clock.value+=dt
 pressure=clamp(pressure+(dt>.021?dt:-dt*.25),0,1)
 if(pressure>.48)low=true
 if(pressure<.12)low=false
 trail-=dt
 if(!foe.dead){
 const s=foe.v.length()
 motionCues(foe,s)
 if(clock.value>=hotUntil&&!low&&trail<=0&&(s>13||foe.chain>=3)){
 accents(foe.p,s>18,foe.chain,s>23);trail=s>23?.017:.048
 }
 if(foe.ground&&(!ground||speed>10&&foe.v.dot(prev)<0))foot(foe.p)
 speed=s;ground=foe.ground;prev.copy(foe.v)
 }else{headingUntil=hotUntil=0;prev.setScalar(0)}
 publish()
 dust.visible=until>clock.value
 if(nextDrop)pools()
 if(next)tumble(dt)
 return low
}
export function resetFX(){
 for(const a of debris)a.life=0
 for(const s of drops)s.start=-10
 hotUntil=turnReady=headingUntil=0;prev.setScalar(0)
 next=nextDrop=0;clock.value+=2;trail=speed=0
 dust.visible=blood.visible=shards.visible=false
}
