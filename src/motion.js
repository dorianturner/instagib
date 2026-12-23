import {arenas,width as W,height as H,player,launchSpeed,gravity,boostCooldown} from './arenas'
import {steer,cadence,hop} from './steer'
import {Box3,Matrix4,Ray} from 'three'
import {support,castStone} from './surface'
import {V,blocks,clamp,arenaId} from './world'
// Intersect the rounded footprint at a given offset along one axis.
function inset(b,axis,q){
 const r=b.radius
 if(!r)return 0
 const u=Math.max(0, b[axis+'0']+r-q,q-b[axis+'1']+r)
 return u===0?0:r-Math.sqrt(Math.max(0,r*r-u*u))
}
function overlaps(b,p,r){
 if(p.z+r<=b.z0||p.z-r>=b.z1||p.x+r<=b.x0||p.x-r>=b.x1)return false
 let dx=inset(b,'z',p.z)
 return p.x+r>b.x0+dx&&p.x-r<b.x1-dx&&p.z+r>b.z0&&p.z-r<b.z1
}
// 4-unit tiles padded beyond one physics step plus the player's radius.
// Preserve insertion order for overlapping stair and wall contacts.
const tiles=[]
export function indexBlocks(){
 if(tiles[arenaId.value])return
 const grid=tiles[arenaId.value]=new Map()
 for(const b of blocks){
 for(let x=Math.floor((b.x0-1)/4);x<=Math.floor((b.x1+1)/4);x++)
 for(let z=Math.floor((b.z0-1)/4);z<=Math.floor((b.z1+1)/4);z++){
 const key=x*64+z
 if(!grid.has(key))grid.set(key,[])
 grid.get(key).push(b)
 }
 }
}
const empty=[]
function nearby(p){
 const grid=tiles[arenaId.value]
 return grid?grid.get(Math.floor(p.x/4)*64+Math.floor(p.z/4))||empty:blocks
}
export function floor(p,r=.25,local=nearby(p)){
 let h=0
 for(let b of local)if(overlaps(b,p,r)&&p.y+.01>=b.y1)h=Math.max(h,b.y1)
 return h
}
export function wall(p,d){
 let t=d.y<0?-p.y/d.y:100
 t=Math.min(t,100)
 if(arenaId.value===1){
 const a=d.x*d.x+d.z*d.z,b=p.x*d.x+p.z*d.z
 if(a>.0001)t=Math.min(t,(Math.sqrt(Math.max(0,b*b+a*((29*W)**2-p.x*p.x-p.z*p.z)))-b)/a)
 }
 if(arenaId.value===3){
 // Exit the union of the two rotundas. Rays may cross the waist.
 const a=d.x*d.x+d.z*d.z
 if(a>.0001){
 let far=0
 for(let i=0;i<2;i++){
 const x=p.x-(i?1:-1)*(p.x<0?-15*W:15*W),b=x*d.x+p.z*d.z
 const disc=b*b+a*(400*W*W-x*x-p.z*p.z)
 if(disc<0)continue
 const root=Math.sqrt(disc)
 if((-b-root)/a<=far+.0001)far=Math.max(far,(root-b)/a)
 }
 t=Math.min(t,far)
 }
 }
 for(let b of blocks){
 let ax=(b.x0-p.x)/(d.x||1e-12),bx=(b.x1-p.x)/(d.x||1e-12)
 let ay=(b.y0-p.y)/(d.y||1e-12),by=(b.y1-p.y)/(d.y||1e-12)
 let az=(b.z0-p.z)/(d.z||1e-12),bz=(b.z1-p.z)/(d.z||1e-12)
 let lo=Math.max(0,Math.min(ax,bx),Math.min(ay,by),Math.min(az,bz))
 if(lo<=Math.min(Math.max(ax,bx),Math.max(ay,by),Math.max(az,bz)))t=Math.min(t,lo)
 }
 return t
}
const inv=new Matrix4(),ray=new Ray()
const va=V(),vb=V(),vc=V(),q=V(),r0=V(),offset=V(),origin=V()
// Only player bolts against rendered opponents get the wider edge test.
// Keep the bot's existing capsule test and its effective bolt width intact.
const botRadius=.048
export const boltRadius=distance=>.1+.0015*clamp(distance,0,40)
// Contiguous triangles belong to the same small pieces of armour. Bake
// conservative bounds once, retaining the original face and edge order.
const groups=new WeakMap(),direct=V(),probe=V(),candidate=V(),bounds=new Box3()
export function indexTargets(targets){
 for(const m of targets){
 const geo=m.geometry,pos=geo.attributes.position
 geo.computeBoundingBox()
 const chunks=[]
 for(let i=0;i<pos.count;i+=72){
 const end=Math.min(i+72,pos.count),box=new Box3()
 for(let j=i;j<end;j++)box.expandByPoint(va.fromBufferAttribute(pos,j))
 chunks.push({box,start:i,end})
 }
 groups.set(m,{chunks,local:new Ray(),scale:0,near:false})
 }
}
function meshContact(p,d,a,limit,radius){
 const {targets,g}=a.model
 ray.set(p,d)
 if(ray.distanceSqToPoint(q.set(a.p.x,a.p.y+1.23,a.p.z))>1.75**2)return null
 g.updateMatrixWorld(true)
 let nearest=limit*limit,found=false
 for(const m of targets){
 if(!m.visible)continue
 const geo=m.geometry,state=groups.get(m),pos=geo.attributes.position
 inv.copy(m.matrixWorld).invert()
 const local=state.local.set(p,d).applyMatrix4(inv)
 const scale=state.scale=offset.setFromMatrixColumn(m.matrixWorld,0).length()
 state.near=local.intersectsBox(bounds.copy(geo.boundingBox).expandByScalar(radius/scale))
 if(!state.near)continue
 for(const {box,start,end} of state.chunks){
 if(!local.intersectsBox(box))continue
 for(let i=start;i<end;i+=3){
 va.fromBufferAttribute(pos,i);vb.fromBufferAttribute(pos,i+1);vc.fromBufferAttribute(pos,i+2)
 const side=m.material.side
 if(side===1?!local.intersectTriangle(vc,vb,va,true,probe):!local.intersectTriangle(va,vb,vc,side===0,probe))continue
 probe.applyMatrix4(m.matrixWorld)
 const dist=probe.distanceToSquared(p)
 if(dist<nearest){nearest=dist;direct.copy(probe);found=true}
 }
 }
 }
 a.precise=found
 if(found)return direct.clone()
 if(!radius)return null
 let best=radius*radius,contact=null
 function edge(u,v,m,scale){
 let along=ray.distanceSqToSegment(u,v,r0,q)*scale*scale
 if(along>=best||r0.distanceToSquared(ray.origin)<1e-10)return
 q.applyMatrix4(m.matrixWorld)
 let t=offset.subVectors(q,p).dot(d)
 if(t<=0||t>=limit)return
 origin.copy(q).addScaledVector(d,-t)
 // Both the outer ray and the line to the actual contact must clear cover.
 if(castStone(origin,d,t,true))return
 const length=offset.length()
 if(length>=limit||castStone(p,offset.multiplyScalar(1/length),length,true))return
 best=along;contact=candidate.copy(q)
 }
 for(let m of targets){
 if(!m.visible)continue
 const {near,local,scale,chunks}=groups.get(m)
 if(!near)continue
 ray.copy(local)
 const pos=m.geometry.attributes.position
 for(const {box,start,end} of chunks){
 if(!ray.intersectsBox(bounds.copy(box).expandByScalar(radius/scale)))continue
 for(let i=start;i<end;i+=3){
 va.fromBufferAttribute(pos,i);vb.fromBufferAttribute(pos,i+1);vc.fromBufferAttribute(pos,i+2)
 edge(va,vb,m,scale);edge(vb,vc,m,scale);edge(vc,va,m,scale)
 }
 }
 }
 return contact?.clone()
}
export function intersect(p,d,a,limit=Infinity,radius){
 if(a.model){
 const h=meshContact(p,d,a,limit,radius??boltRadius(p.distanceTo(a.p)))
 if(!h)return Infinity
 a.contact=h
 let local=a.model.body.worldToLocal(h.clone())
 a.headHit=a.precise&&local.y>1.63&&Math.abs(local.x)<(local.y>2.1?.59:.36)&&local.z>-.36
 a.lowHit=a.precise&&Math.abs(local.y-.85)<.155&&Math.abs(local.x)<.26
 return h.distanceTo(p)
 }

 radius??=botRadius
 let x=a.p.x-p.x,z=a.p.z-p.z,t=Infinity
 for(let [h,r] of [[.39,.42],[.84,.455],[1.31,.526],[1.81,.385]]){
 h*=.73*player;r=r*.73*player+radius;let y=a.p.y+h-p.y,b=x*d.x+y*d.y+z*d.z,k=r*r-x*x-y*y-z*z+b*b
 if(k>=0&&b+Math.sqrt(k)>=0){let u=Math.max(0,b-Math.sqrt(k));if(u<t){t=u;a.headHit=h>1.23*player;a.lowHit=!a.headHit&&Math.abs(p.y+d.y*u-a.p.y-.61*player)<.115*player&&Math.abs(x*d.z-z*d.x)<.19*player}}
 }
 return t
}
// Signed edge distance for both mirrored sectors of a gallery.
// The inner edge is circular and the two ends are radial cuts.
function gallery(p,upper){
 const angle=upper?1.27:.37
 return Math.min(Math.hypot(p.x,p.z)-(upper?21.4:19.9)*W,Math.abs(p.z)*Math.cos(angle)-Math.abs(p.x)*Math.sin(angle))
}
const r=.25*player,head=1.51*player
export function motion(a,wish,jump,boost,dt){
 let {p,v}=a,old=p.y,ground=a.ground
 if(ground)a.grace=.088;else a.grace-=dt
 cadence(a,dt)
 if(jump&&a.grace>0){a.hopped=hop(a);v.y=12.9;a.grace=-1;a.ground=false;a.jumped=true}
 if(boost&&a.boost<=0){
 v.copy(boost).multiplyScalar(-launchSpeed)
 a.turn=0;a.impulse=.115;a.flow=false
 a.boost=boostCooldown;a.grace=-1;a.ground=false;a.launched=true
 }
 a.boost-=dt
 steer(a,wish,dt)
 const local=nearby(p)
 a.blocked=false
 for(let axis of ['x','z']){
 let other=axis==='x'?'z':'x',delta=v[axis]*dt,lo=axis+'0',hi=axis+'1',side0=other+'0',side1=other+'1'
 if(!delta)continue
 const before=p[axis]
 p[axis]+=delta
 if(arenaId.value===1&&p.y+head>3.92*H&&p.y<8*H){
 const upper=p.y>=4.999*H
 const rise=(upper?8:5)*H-p.y
 if(gallery(p,upper)>-r){
 if(a.ground&&v.y<=0&&rise<.555*H)p.y+=rise
 else{
 const after=gallery(p,upper)
 p[axis]=before
 if(after>gallery(p,upper)){v[axis]=0;a.blocked=true;continue}
 p[axis]+=delta
 }
 }
 }
 for(let b of local){
 if(p.y>=b.y1-.001||p.y+head<=b.y0+.001||p[other]+r<=b[side0]+.00001||p[other]-r>=b[side1]-.00001||p[axis]+r<=b[lo]||p[axis]-r>=b[hi])continue
 let pad=inset(b,other,p[other])
 if(p[axis]+r<=b[lo]+pad||p[axis]-r>=b[hi]-pad)continue
 if(b.y1-p.y<.555*H&&v.y<=0&&a.ground){p.y=b.y1;continue}
 // Resolve only faces crossed this tick. An existing overlap must
 // never push the player across an entire slab. Allow movement out.
 const low=b[lo]+pad-r,high=b[hi]-pad+r
 if(before>low&&before<high){
 if((before-low<high-before)===(delta<0))continue
 p[axis]=before
 }else p[axis]=delta>0?low:high
 v[axis]=0;a.blocked=true
 }
 }
 p.x=clamp(p.x,-35.72*W,35.72*W);p.z=clamp(p.z,-30.72*W,30.72*W)
 if(arenaId.value===1||arenaId.value===3){
 const center=arenaId.value===1?0:p.x<0?-15*W:15*W
 const limit=center?19.68*W:28.7*W
 const radius=Math.hypot(p.x-center,p.z)
 if(radius>limit){
 const x=(p.x-center)/radius,z=p.z/radius,out=Math.max(0,v.x*x+v.z*z)
 p.x=center+x*limit;p.z=z*limit;v.x-=out*x;v.z-=out*z;a.blocked=true
 }
 }
 let bottom=floor(p,r-.0001,local),top=(arenas[arenaId.value].ceiling??27)-1.58*player
 if(arenaId.value===1&&gallery(p,false)>-r){
 if(p.y+head<=3.921*H)top=3.92*H-head
 if(p.y>=4.999*H)bottom=Math.max(bottom,5*H)
 if(p.y>=7.999*H&&gallery(p,true)>-r)bottom=8*H
 }
 for(let b of local)if(b.y0>p.y+head-.002&&overlaps(b,p,r))top=Math.min(top,b.y0-head)
 if(v.y<=0)bottom=support(p,bottom,a.ground?.45*H:0,top)
 v.y-=gravity*dt;p.y+=dt*v.y
 if(p.y>top){p.y=top;v.y=Math.min(0,v.y)}
 a.ground=p.y<=bottom||(ground&&v.y<=0&&p.y-bottom<.34)
 if(a.ground){if(v.y< -8)a.landed=true;p.y=bottom;v.y=0}
 // Carry uphill speed off the broken sword at the crossguard.
 if(arenaId.value===3&&ground&&a.ground&&v.x>7&&old>=3*H&&
    Math.abs(p.z/W+10.9)<1.2&&p.x>=23.65*W&&p.x-v.x*dt<23.65*W){
 v.y=v.x*.324*H/W;a.ground=false
 }
 if(a.ground&&p.y>old)a.step+=p.y-old
 a.step=Math.min(.57,a.step)*Math.exp(-dt*18)
}
