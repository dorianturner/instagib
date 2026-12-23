import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import {V,pi,TAU,sin,cos,clamp,scene,cam,group,mesh,mat,ring,ball,tube,glow,shadow,texture} from './world'
import {box,batch} from './court'
const iron=0x34313b,ebony=0x19151d,wood=0x632b1d,gold=0xe7a24f,steel=0xbfc1d0,ember=0xff5325,ruby=0xaa092c,bone=0xffe6af
const line=new T.CylinderGeometry(1,1,1,12),up=V(0,1,0)
const rodDelta=V()
function join(m,a,b,r){let d=rodDelta.subVectors(b,a);m.position.lerpVectors(a,b,.5);m.scale.set(r,d.length(),r);m.quaternion.setFromUnitVectors(up,d.normalize());return m}
function rod(g,c,a,b,r,lit=true){return join(mesh(g,line,c,0,0,0,lit),a,b,r)}
function band(g,c,points,w){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points),28,w,10,false),c)}
export const hand=new T.Scene(),eye=new T.PerspectiveCamera(65,1,.01,5)
hand.add(eye,new T.HemisphereLight(0xffefd4,0xb6a4bf,1.67))
let key=new T.DirectionalLight(0xffc695,2.18);key.position.set(-5,7,1);hand.add(key)
export function crossbow(){
 let g=group(eye),fixed=group(g),bolt=group(g),strings=[],arms=[]
 mesh(fixed,new RoundedBoxGeometry(.168,.15,1.17,3,.052),wood)
 box(fixed,iron,0,.071,-.08,.151,.032,1.1)
 box(fixed,ebony,0,.094,-.08,.037,.012,1.1)
 for(let i=0;i<7;i++)mesh(fixed,new RoundedBoxGeometry(.178,.165,.072,2,.035),i%3?iron:gold,0,-.002,.19+i*.055)
 for(let k of [-1,1]){
 box(fixed,gold,k*.062,.094,-.09,.008,.008,1.08)
 box(fixed,iron,.088*k,0,-.065,.024,.164,.43)
 for(let i=0;i<7;i++)ball(fixed,gold,k*.1,.048,-.25+i*.06,.013)
 let pts=[V(0,.02,-.44),V(k*.22,.01,-.49),V(k*.44,.035,-.43),V(k*.64,.08,-.245),V(k*.77,.125,-.22)]
 const arm=group(g)
 arms.push({arm,k})
 for(let h of [-.029,0,.029])band(arm,h===0?iron:ebony,pts.map(p=>p.clone().add(V(0,h,0))),.029)
 band(arm,gold,pts.map(p=>p.clone().add(V(0,.055,.007))),.008)
 band(arm,steel,pts.map(p=>p.clone().add(V(0,0,.024))),.01)
 for(let j of [1,2,3,4]){
 let p=pts[j],f=mesh(arm,new RoundedBoxGeometry(.051,.132,.079,2,.022),j===4?gold:iron,p.x,p.y,p.z);f.rotation.y=-k*.52
 ball(arm,gold,p.x,p.y,p.z+.041,.015)
 }
 let tip=pts[4];strings.push({arm,m:mesh(g,line,0xfbd4a1),tip})
 let thorn=mesh(arm,new T.ConeGeometry(.047,.21,12),gold,k*.755,.19,-.232);thorn.rotation.z=k*.55
 rod(fixed,iron,V(k*.11,-.038,-.18),V(k*.39,.02,-.43),.027)
 ring(fixed,gold,k*.151,.04,-.404,.073,.013,false,true)
 box(fixed,gold,k*.115,.035,-.424,.035,.21,.04)
 }
 rod(bolt,wood,V(0,.126,.34),V(0,.126,-.76),.018)
 rod(bolt,0xffc65e,V(0,.137,.36),V(0,.137,-.72),.008,false)
 let head=mesh(bolt,new T.ConeGeometry(.038,.23,10),steel,0,.126,-.818);head.rotation.x=-pi/2
 for(let k of [-1,1]){let feather=box(bolt,0xb1241c,k*.028,.145,.19,.016,.056,.175);feather.rotation.z=-k*.66}
 // Pitted metal and age-darkened timber.
 const grain=texture(512,(c,n)=>{
 let image=c.createImageData(n,n),data=image.data
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 let i=(y*n+x)*4,v=181+Math.random()*66+19*sin(x/4+cos(y*.021)*2)+11*sin(.7*x+y*.03)
 if(Math.random()<.04)v*=.37
 data[i]=v;data[i+1]=v;data[i+2]=v;data[i+3]=255
 }
 c.putImageData(image,0,0)
 for(let i=0;i<430;i++){c.fillStyle='#140f0c5c';c.fillRect(Math.random()*512,Math.random()*512,Math.random()*22,1)}
 })
 let finishes=new Map()
 ;[fixed,...arms.map(a=>a.arm)].flatMap(x=>x.children).forEach(m=>{
 if(!m.material.isMeshStandardMaterial)return
 let c=m.material
 if(!finishes.has(c)){let f=c.clone();f.map=grain;f.bumpMap=grain;f.bumpScale=.019;f.roughness=.53;finishes.set(c,f)}
 m.material=finishes.get(c)
 })
 for(let k of [-1,1])for(let j=0;j<6;j++){
 let p=V(k*(.225+j*.026),.083,-.49+.006*j)
 let stud=box(arms[k>0?1:0].arm,gold,p.x,p.y,p.z,.012,.014,.06);stud.rotation.y=-k*.54
 }
 const skin=Object.entries({iron,ebony,wood,gold,steel}).map(([key,hex])=>({key,hex,material:finishes.get(mat(hex))})).filter(s=>s.material)
 let runeTint=0xffce80
 function finish(item){
 for(const {key,hex,material} of skin)material.color.setHex(item[key]??hex)
 runeTint=item.rune??0xffce80
 }
 const flash=glow(g,0xffae50,0,.126,-.71,.66)
 const rim=new T.DirectionalLight(0x84caff,1.75);rim.position.set(2,2,-4);hand.add(rim)
 for(const {arm} of arms)batch(arm)
 batch(fixed);g.scale.setScalar(.8)
 const runeMat=new T.MeshBasicMaterial({color:0xffc568})
 const sigils=group(g)
 for(const k of [-1,1]){
 for(let j=0;j<5;j++){
 const x=k*(.17+.076*j)
 for(const sign of [-1,1])box(sigils,runeMat,x+sign*.008,.083,-.491+j*.014,.008,.012,.044).rotation.y=sign*.51
 }
 for(let j=0;j<3;j++)box(sigils,runeMat,.047*k,.101,.07+j*.088,.039,.006,.018).rotation.y=k*.46
 }
 batch(sigils)
 const sparks=new T.BufferGeometry(),seeds=[]
 for(let i=0;i<88;i++)seeds.push(Math.random(),Math.random(),Math.random())
 sparks.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
 const time={value:0},heat={value:0},mode={value:0}
 const motes=new T.Points(sparks,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time,heat,mode},
 vertexShader:`uniform float time,heat,mode;varying vec4 tint;
 void main(){
 float a=fract(time*1.75+position.y);
 float k=position.x>.5?1.:-1.;
 vec3 p=vec3(k*(.14+position.z*.39+a*.16),.06+a*a*.42,-.43+.2*position.x);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 bool smoke=mode>=7.&&position.z>.7;
 gl_PointSize=(smoke?14.:2.7)*(1.-a);
 tint=vec4(mode<0.?vec3(1.,.01,.035):smoke?vec3(.08,.04,.03):mix(vec3(1.,.25,.04),vec3(1.,.91,.61),position.z),heat*(1.-a)*(smoke?.23:.86));
 }`,fragmentShader:`varying vec4 tint;void main(){gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))));}`}))
 motes.frustumCulled=false;g.add(motes)
 const crest=group(g)
 for(let k of [-1,1]){
 ring(crest,runeMat,k*.151,.04,-.383,.086,.003,false)
 for(let j=0;j<3;j++)box(crest,runeMat,k*(.46+.046*j),.13,-.338+j*.022,.006,.18-.032*j,.008).rotation.z=-k*.54
 }
 batch(crest)
 const pin=box(g,gold,0,.106,.374,.105,.052,.046)
 const tipPos=V(),nock=V()
 return {g,bolt,strings,finish,update(cd,kick,bob,side,speed,turn,style,level,age,perfect,low){
 // Dip, release, spin once about the selected axis, then absorb the catch.
 let t=clamp(.54-cd,0,.54),draw=T.MathUtils.smoothstep(t,.075,.445)
 let slide=T.MathUtils.smoothstep(t,.26,.515)
 let vibration=Math.exp(-t*19)*sin(145*t)
 let flex=.128*(1-draw)+.039*vibration
 const u=clamp((turn-.09)/.73,0,1)
 const lift=4*u*(1-u)
 const dip=turn<.09?sin(pi*turn/.09):0
 const catchPhase=clamp((turn-.82)/.18,0,1)
 const settle=sin(TAU*catchPhase)*(1-catchPhase)**2
 const spin=TAU*u-.11*dip+.16*settle
 // Throw out to the right so the riser clears the reticle even at half-turn.
 const reach=1-(1-lift)**4
 g.position.set(.184+side*.014+.72*reach,-.342+bob-.04*speed+.67*lift-.48*(reach-lift)-.055*dip-.14*settle,-1.008+kick*.095-.08*speed-.55*lift)
 g.rotation.set(.073+kick*.112-.08*speed,.168+.65*lift,-.063-side*.045-.105*sin(draw*pi)-.19*lift)
 if(style===0){g.rotateX(spin);g.position.x+=.12*reach}
 else if(style===1)g.rotateZ(spin)
 else if(style===3)g.rotateX(-spin)
 else g.rotateY(spin)
 time.value=age
 heat.value=Math.max(level>=3?.48:0,style===5?lift:0,kick*.76)
 mode.value=style===5&&lift>.1?-1:level
 motes.visible=heat.value>.01&&!low
 crest.visible=level>=15
 runeMat.color.setHex(level>=10?0xfff5ca:level>=5?0xff253a:level>=2?0xff6630:runeTint)
 runeMat.color.multiplyScalar(.05+.25*draw+(cd<=0?.86:0)+lift*.81)
 flash.material.color.setHex(perfect?0xffffff:level>=5?0xff301c:0xffae50)
 flash.material.opacity=kick**3*(perfect?1.55:.84);key.intensity=2.18+kick**3*6
 bolt.visible=t>.26;bolt.position.set(.095*(1-slide),.117*(1-slide),.19*(1-slide))
 bolt.rotation.z=(1-slide)*.85
 pin.position.y=.077+.032*T.MathUtils.smoothstep(t,.423,.49)
 pin.rotation.x=.72*(1-draw)
 nock.set(0,.122+.035*vibration,-.4+.74*draw+.09*vibration)
 for(const {arm,k} of arms){
 arm.rotation.y=k*flex
 arm.position.set(.44*sin(k*flex),0,.44*(cos(flex)-1))
 }
 for(let {m,tip,arm} of strings){
 tipPos.copy(tip).applyQuaternion(arm.quaternion).add(arm.position)
 join(m,tipPos,nock,.0055)
 }
 }}
}
// Curved, tapering ridges and limbs with a smooth changing cross section.
function sculpt(g,c,path,width,depth=1){
 const curve=new T.CatmullRomCurve3(path),n=16,sides=12
 const f=curve.computeFrenetFrames(n,false),v=[],uv=[],idx=[]
 for(let j=0;j<=n;j++){
 let t=j/n,p=curve.getPointAt(t),u=t*(width.length-1),k=Math.min(width.length-2,Math.floor(u))
 let r=Math.max(.001,T.MathUtils.lerp(width[k],width[k+1],u-k))
 for(let l=0;l<sides;l++){
 let a=TAU*l/sides,q=p.clone().addScaledVector(f.normals[j],r*cos(a)).addScaledVector(f.binormals[j],depth*r*sin(a))
 v.push(q.x,q.y,q.z);uv.push(l/sides,t)
 if(j){let m=(j-1)*sides+l,b=(j-1)*sides+(l+1)%sides
 idx.push(m,b,m+sides,b,b+sides,m+sides)}
 }
 }
 let geo=new T.BufferGeometry().setIndex(idx)
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.computeVertexNormals();return mesh(g,geo,c)
}
// Red normally, bright blue and heavier while spawn protection holds.
const rimColor=new T.Vector3(1,.23,.36),safeColor=new T.Vector3(.12,.5,1)
export function outline(model,safe){
 model.rim.tint.value=safe?safeColor:rimColor
 model.rim.weight.value=safe?1.5:1
}
const demonScale=.73*1.25
export function knight(i){
 let g=group(),body=group(g),legs=[],mark=ring(g,0xffec9a,0,2.99,0,.29,.022,false)
 sculpt(body,iron,[V(0,.7,-.03),V(0,1.06,-.04),V(0,1.48,0),V(0,1.69,0)],[.18,.32,.27,.46,.517,.19],.79)
 for(let k of [-1,1]){
 sculpt(body,0x740b25,[V(.12*k,1.48,-.2),V(.23*k,1,-.23),V(.33*k,.63,-.33),V(.39*k,.31,-.49)],[.09,.23,.2,.125,0],.54)
 for(let j=0;j<3;j++){
 let y=1.56-j*.15
 sculpt(body,j?iron:ruby,[V(.42*k,y,.08),V(.26*k,y-.02,.271),V(.045*k,y-.14,.29)],[.01,.106,.083,0],.7)
 }
 }
 const faceStart=body.children.length
 ball(body,0x98152c,0,1.82,0,.352).scale.set(.373,.404,.352)
 for(let k of [-1,1]){
 rod(body,gold,V(0,1.96,.29),V(k*.25,1.96,.18),.023)
 rod(body,gold,V(0,2.15,.04),V(0,1.93,.318),.022)
 rod(body,iron,V(0,1.82,.34),V(.11*k,1.63,.266),.042)
 rod(body,gold,V(.42*k,1.57,.18),V(.07*k,1.13,.3),.023)
 for(let j=0;j<3;j++)rod(body,0xff4733,V(.17*k,1.77-.037*j,.28),V(.12*k,1.77-.037*j,.307),.008,false)
 }
 const faceEnd=body.children.length
 tube(body,ebony,0,.96,0,.37,.12)
 ball(body,gold,0,.97,.353,.088)
 const visorStart=body.children.length
 ball(body,0x331622,0,1.868,0,.315).scale.set(.322,.355,.32)
 ball(body,0xff2041,0,1.88,.232,.21,false).scale.set(.248,.077,.135)
 for(let k of [-1,1]){
 let eye=ball(body,0xfff9d2,k*.108,1.89,.356,.1,false)
 eye.scale.set(.106,.027,.018);eye.rotation.z=k*.26
 ball(body,iron,k*.3,1.16,.46,.14)
 band(body,gold,[V(.12*k,1.65,.18),V(.38*k,1.76,.09),V(.67*k,1.54,.03)],.028)
 }
 const visorEnd=body.children.length
 ball(body,0xff3031,0,1.38,.317,.12,false).scale.set(.112,.206,.06)
 ball(body,0xffec9a,0,1.39,.37,.074,false)
 for(let k of [-1,1]){
 let leg=group(g);leg.position.set(.185*k,.86,0);legs.push(leg)
 sculpt(leg,ebony,[V(0,.06,0),V(.038*k,-.33,.081),V(0,-.59,-.04),V(0,-.79,.01)],[.13,.184,.128,.148,.086,.08]);ball(leg,iron,0,-.735,.046,.2).scale.set(.16,.135,.246);ball(leg,ruby,0,-.37,.08,.162)
 ball(body,0xcf122a,.4655*k,1.51,0,.24).scale.set(.2905,.244,.318)
 sculpt(body,iron,[V(.49*k,1.49,0),V(k*.57,1.16,.15),V(k*.3,1.16,.46)],[.125,.156,.1,.152,.08])
 rod(body,gold,V(.172*k,2.04,0),V(.35*k,2.32,-.06),.052)
 rod(body,ebony,V(0,1.24,.65),V(k*.47,1.26,.48),.054).userData.weapon=true
 band(body,ruby,[V(k*.19,1.5,-.33),V(k*.26,1,-.41),V(k*.39,.4,-.49)],.036)
 }
 rod(body,wood,V(0,1.2,.27),V(0,1.22,.93),.069).userData.weapon=true
 const crown=body.children.length
 // Crown horns, fangs and folded wings.
 for(let k of [-1,1]){
 sculpt(body,bone,[V(k*.189,2.01,0),V(k*.432,2.16,-.052),V(k*.507,2.42,-.144),V(k*.404,2.69,-.134)],[.138,.129,.084,.045,0])
 sculpt(body,0x590b29,[V(.31*k,1.31,-.16),V(.53*k,1.76,-.24),V(.78*k,1.97,-.31),V(.68*k,1.58,-.37),V(.55*k,1.02,-.39)],[.076,.166,.097,.103,0],.67)
 sculpt(body,ruby,[V(.36*k,1.46,-.18),V(.61*k,1.85,-.27),V(.86*k,2.16,-.3)],[.116,.086,0])
 let fang=mesh(body,new T.ConeGeometry(.041,.18,12),bone,k*.107,1.69,.33);fang.rotation.z=pi
 }
 prepare(body,legs)
 const helmet=group(),weapon=group(),horns=group()
 horns.position.y=2.01;helmet.position.y=1.69;weapon.position.set(0,1.18,.39)
 const trim=mat(0xcf122a).clone()
 body.children.slice().forEach((m,j)=>{
 if(m.material===mat(0xcf122a))m.material=trim
 const face=j>=faceStart&&j<faceEnd||j>=visorStart&&j<visorEnd&&m.position.y>1.77||j>=crown&&((j-crown)%4===0||(j-crown)%4===3)
 const part=j>=crown&&(j-crown)%4===0?horns:m.userData.weapon?weapon:face?helmet:null
 if(part){m.position.sub(part.position);part.add(m)}
 })
 const parts=[body,...legs,weapon,helmet,horns]
 for(const part of parts)batch(part)
 body.add(weapon,helmet);horns.position.y-=helmet.position.y;helmet.add(horns)
 const bolt=rod(weapon,0xffdfa0,V(0,.115,.07),V(0,.115,.79),.022,false)
 bolt.geometry=bolt.geometry.clone().applyMatrix4(new T.Matrix4().makeRotationX(pi/2)).scale(.022,.022,.72).translate(0,.115,.32).toNonIndexed()
 bolt.scale.setScalar(1);bolt.rotation.set(0,0,0);bolt.position.set(0,0,.07)
 g.scale.setScalar(demonScale)
 // Keep fog on the architecture without washing out distant armour.
 const finishes=new Map([[trim,trim]])
 for(const part of parts)for(const m of part.children)if(m.isMesh){
 const c=m.material
 if(!finishes.has(c))finishes.set(c,c.clone())
 m.material=finishes.get(c)
 m.material.fog=false
 }
 const rim={tint:{value:rimColor},weight:{value:1}}
 for(let part of parts){
 let shell=group(part)
 // All parts were baked into parent coordinates, so share one outline draw per joint.
 let edges=mergeGeometries(part.children.filter(m=>m.isMesh).map(m=>m.geometry))
 let edge=new T.Mesh(edges,new T.ShaderMaterial({
 side:T.BackSide,uniforms:rim,vertexShader:`uniform float weight;void main(){vec4 q=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);q.xy+=n.xy*weight*(.014+.0038*abs(q.z));gl_Position=projectionMatrix*q;}`,
 fragmentShader:'uniform vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'
 }))
 shell.add(edge)
 }
 let light=glow(g,0xff1532,0,1.55,.05,2.3)
 return {g,rim,legs,body,helmet,horns,weapon,bolt,trim,targets:parts.flatMap(part=>part.children.filter(m=>m.isMesh)),mark,light,shade:shadow(scene,0,0,2.9),i}
}
const beams=[],bits=[]
export function trace(a,b,own,head=false,level=0,tint,parent=scene,pool=beams){
 const linger=clamp((a.distanceTo(b)-20)*.003,0,.11)
 for(let pass=0;pass<2;pass++){
 let m=pool.find(o=>!o.visible)
 if(!m){m=mesh(parent,line,new T.MeshBasicMaterial({transparent:true,depthWrite:false}));pool.push(m)}
 m.visible=true;m.material.color.set(pass?tint??(head?0xff0032:own?level>=10?0xffe38a:0xff9e32:0xf8194d):head?0xffe5eb:0xfff4d4)
 m.life=m.max=linger+(pass?.21:.116)+Math.min(level,10)*.006;m.amp=pass?.36:1;m.material.opacity=m.amp;join(m,a,b,pass?.087:.034)
 }
}
export function fadeBeams(pool,dt){for(let m of pool)if(m.visible){m.life-=dt;m.visible=m.life>0;m.material.opacity=m.amp*m.life/m.max}}
const fragment=new T.OctahedronGeometry(.88)
const chips=new T.InstancedMesh(fragment,new T.MeshBasicMaterial(),100)
chips.count=0;chips.frustumCulled=false;scene.add(chips)
for(let i=0;i<100;i++){let o=new T.Object3D();o.visible=false;o.v=V();bits.push(o)}
export function shatter(p,big){
 for(let i=0;i<(big?48:18);i++){
 let m=bits.find(o=>!o.visible)
 if(!m)break
 m.visible=true;m.position.copy(p);m.v.randomDirection().multiplyScalar(2+Math.random()*(big?10:4));m.v.y+=big?4:1
 m.life=m.max=(big?.46:.16)+Math.random()*.31
 m.size=(big?.13:.045)*(.5+Math.random())
 m.material=mat(i%3===0?0xffda88:big?i%2?0x8b0526:0xff1348:ember,false)
 }
}
// Reuse expanding shock fronts for the different impacts.
const waves=Array.from({length:6},()=>{
 let m=mesh(scene,new T.RingGeometry(.946,1,56),new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}))
 m.visible=false;return m
})
let front=0
export function wave(p,r,color,flat=false,tilt=0){
 let m=waves[front++%waves.length];m.position.copy(p)
 if(flat){m.rotation.set(-pi/2,0,0);m.position.y+=.07}
 else{m.quaternion.copy(cam.quaternion);if(tilt){m.rotateZ(tilt*.77);m.rotateX(1.07)}}
 m.radius=r;m.visible=true;m.life=0;m.material.opacity=.9;m.material.color.set(color);m.scale.setScalar(.001)
}
export function animate(dt){
 for(let m of waves)if(m.visible){
 m.life+=dt/(m.radius>2?.5:.26)
 let t=clamp(m.life,0,1);m.visible=t<1;m.material.opacity=.86*(1-t)**2
 m.scale.setScalar(m.radius*t*(2-t))
 }
 if(blast.visible){life.value+=dt*(blast.userData.distant?.78:1);ghost.visible=ghost.visible&&life.value<.32;flare.material.opacity=1.75*Math.exp(-life.value*11);blast.visible=life.value<1.36}
 fadeBeams(beams,dt)
 chips.count=0;for(let m of bits)if(m.visible){m.life-=dt;m.visible=m.life>0;m.v.y-=24*dt;m.position.addScaledVector(m.v,dt);m.rotation.x+=dt*7;m.rotation.z+=dt*11;let s=Math.max(.001,m.size*m.life/m.max);m.scale.set(s,s*2.8,s);m.updateMatrix();chips.setMatrixAt(chips.count,m.matrix);chips.setColorAt(chips.count++,m.material.color)}
 chips.visible=chips.count>0
 if(chips.visible){chips.instanceMatrix.needsUpdate=true;chips.instanceColor.needsUpdate=true}
}

import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export const blast=group(),life={value:9},drive={value:V()},baseY={value:-1},hue={value:new T.Color(1,1,1)},dye={value:0},fall={value:11}
let sparksGPU,ghost
blast.visible=false
function prepare(body,legs){
 const pieces=[]
 function add(geo,center,velocity,col){
 let n=geo.attributes.position.count
 for(let k of Object.keys(geo.attributes))if(k!=='position')geo.deleteAttribute(k)
 for(let [name,v] of Object.entries({pivot:center,impulse:velocity,tint:col})){
 let buf=new Float32Array(3*n)
 for(let j=0;j<n;j++)v.toArray(buf,3*j)
 geo.setAttribute(name,new T.BufferAttribute(buf,3))
 }
 pieces.push(geo)
 }
 for(let node of [body,...legs])for(let m of node.children){
 m.updateMatrix()
 let geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
 geo.applyMatrix4(m.matrix).translate(node.position.x,node.position.y,node.position.z).scale(demonScale,demonScale,demonScale).translate(0,-.98*1.25,0)
 geo.computeBoundingSphere()
 let p=geo.boundingSphere.center
 add(geo,p,V().randomDirection().multiplyScalar(3+Math.random()*6).addScaledVector(p,4).add(V(0,4,0)),m.material.color.clone().multiplyScalar(2.5))
 }
 const soul=mesh(blast,mergeGeometries(pieces),new T.ShaderMaterial({
 transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{t:life},
 vertexShader:`uniform float t;void main(){float k=smoothstep(.13,.32,t);vec3 p=position*(1.-k);
 p.x+=.023*sin(p.y*23.+t*15.);p.y+=t*.68;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform float t;void main(){gl_FragColor=vec4(.65,.91,1.,.34*(1.-smoothstep(.10,.32,t)));}`}))
 soul.frustumCulled=false;ghost=soul
 const shard=new T.OctahedronGeometry(1)
 for(let j=0;j<230;j++){
 let d=V().randomDirection(),p=d.clone().multiplyScalar(.16),size=(.022+Math.random()*.096)*(j%4===2?1:1.55)
 let geo=shard.clone().scale(size,.7*size,2.1*size).translate(p.x,p.y,p.z)
 add(geo,p,d.multiplyScalar(3+(j%4===2?14:17)*Math.random()).add(V(0,3,0)),new T.Color([0x98072b,0xff1746,0xffb342,0x400b23][j%4]))
 }
 let m=mesh(blast,mergeGeometries(pieces),new T.ShaderMaterial({
 uniforms:{t:life,drive,baseY,hue,dye,fall},vertexShader:`attribute vec3 pivot,impulse,tint;uniform float t,baseY,dye,fall;uniform vec3 hue;uniform vec3 drive;varying vec3 v;
 void main(){
 float a=min(t,.9)*(impulse.x+10.);vec3 p=(position-pivot)*(1.-smoothstep(.9,1.34,t));
 p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
 p.yz=mat2(cos(1.4*a),sin(1.4*a),-sin(1.4*a),cos(1.4*a))*p.yz;
 vec3 force=drive*(.6+.35*sin(impulse.x));
 if(pivot.y>.31)force*=1.34;
 p+=pivot+(impulse+force)*(1.-exp(-1.75*t))*.57;p.y-=fall*t*t;
 if(p.y<baseY&&fall>0.){
 float vy=impulse.y+drive.y*.6;
 float land=(vy+sqrt(max(0.,vy*vy+4.*fall*(pivot.y-baseY))))/(2.*fall);
 float b=max(0.,t-land);
 p.y=baseY+.03+abs(sin(b*14.))*exp(-b*6.)*.55;
 }
 v=mix(tint,hue*(.35+.9*length(tint)),dye)+mix(vec3(1.,.23,.03),hue,dye)*exp(-t*8.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 v;void main(){gl_FragColor=vec4(v,1.);
 #include <colorspace_fragment>
 }`}))
 m.frustumCulled=false
 let p=[],seeds=[]
 for(let i=0;i<3000;i++){
 let v=V().randomDirection().multiplyScalar(2+Math.random()**2*32)
 p.push(...v.toArray());seeds.push(Math.random())
 }
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,1))
 let sparks=new T.Points(geo,new T.ShaderMaterial({uniforms:{t:life,drive,hue,dye},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float t,dye;uniform vec3 drive,hue;attribute float seed;varying vec4 col;
 void main(){
 float u=max(0.,t-.075*seed);
 vec3 p=(position+drive*seed)*(1.-exp(-4.*u))*.25;
 p.y+=u*(seed*6.-u*6.);
 vec4 q=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*q;
 float alpha=1.-smoothstep(.09,.39+seed*.96,u);
 col=vec4(mix(mix(vec3(1.,.035,.025),vec3(1.,.76,.26),seed*seed),hue*(.7+.6*seed),dye),alpha*.9);
 gl_PointSize=clamp((30.+seed*84.)/max(1.,-q.z),1.,19.)*alpha;}`,
 fragmentShader:`varying vec4 col;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(col.rgb,col.a*(1.-smoothstep(.05,.5,d)));}`
 }))
 sparksGPU=sparks;sparks.frustumCulled=false;blast.add(sparks)
}
const flare=glow(blast,0xff9340,0,0,0,7)
export function explode(p,yaw,d,floor=0,fast=false,low=false,head=false,distant=false,style=null){
 dye.value=style?.amount??0;fall.value=style?.fall??11
 if(style?.color)hue.value.setHex(style.color)
 flare.material.color.setHex(style?.color??0xff9340)
 blast.userData.distant=distant
 baseY.value=floor-p.y
 ghost.visible=!low
 sparksGPU.geometry.setDrawRange(0,low?900:3000)
 if(d)drive.value.copy(d).applyAxisAngle(up,-yaw).multiplyScalar(distant?23:fast?19:12);else drive.value.setScalar(0)
 if(head)drive.value.y+=3
 life.value=0;blast.visible=true;blast.position.copy(p);blast.rotation.y=yaw
}


// The replay camera rides behind this bolt. Hidden during play.
export const replayBolt=(()=>{
 const g=group(scene),body=group(g)
 rod(body,wood,V(0,0,.5),V(0,0,-.42),.02)
 rod(body,0xffc65e,V(0,.013,.5),V(0,.013,-.4),.008,false)
 const tip=mesh(body,new T.ConeGeometry(.045,.24,10),0xdfe4f2,0,0,-.52,false);tip.rotation.x=-pi/2
 for(let k=0;k<3;k++){
 const fletch=box(body,0xd23a2a,sin(k*TAU/3)*.045,cos(k*TAU/3)*.045,.36,.014,.085,.2,false)
 fletch.rotation.z=-k*TAU/3
 }
 const streak=new T.Mesh(new T.ConeGeometry(.055,1.5,12,1,true),new T.MeshBasicMaterial({transparent:true,opacity:.34,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}))
 streak.rotation.x=pi/2;streak.position.z=.45;g.add(streak)
 const spark=glow(g,0xffae50,0,0,-.55,.5)
 g.visible=false
 return {g,body,paint(color){streak.material.color.set(color);spark.material.color.set(color)}}
})()
