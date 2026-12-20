import {Raycaster,Matrix4,Ray} from 'three'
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
 if(a>.0001)t=Math.min(t,(Math.sqrt(Math.max(0,b*b+a*(29*29-p.x*p.x-p.z*p.z)))-b)/a)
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
const rc=new Raycaster(),hits=[],inv=new Matrix4(),ray=new Ray()
const va=V(),vb=V(),vc=V(),q=V(),r0=V(),offset=V(),origin=V()
export const boltRadius=.048
// First test the rendered faces. For a grazing cylinder, the closest
// projected point of any missed triangle is on one of its three edges.
// All character meshes have uniform world scale after batching the legs.
function meshContact(p,d,a,limit,radius){
 const {targets,g}=a.model
 rc.set(p,d)
 if(rc.ray.distanceSqToPoint(q.set(a.p.x,a.p.y+1.01,a.p.z))>1.55)return null
 g.updateMatrixWorld(true)
 hits.length=0;rc.intersectObjects(targets,false,hits)
 while(hits.length&&!hits[0].object.visible)hits.shift()
 if(hits.length&&hits[0].distance<limit)return hits[0].point
 if(!radius)return null
 let best=radius*radius,contact=null
 function edge(u,v,m,scale){
 let along=ray.distanceSqToSegment(u,v,r0,q)*scale*scale
 if(along>=best||r0.distanceToSquared(ray.origin)<1e-10)return
 q.applyMatrix4(m.matrixWorld)
 let t=offset.subVectors(q,p).dot(d)
 if(t<=0)return
 origin.copy(q).addScaledVector(d,-t)
 if(castStone(origin,d,t))return
 best=along;contact=q.clone()
 }
 for(let m of targets){
 if(!m.visible)continue
 let geo=m.geometry
 if(!geo.boundingSphere)geo.computeBoundingSphere()
 inv.copy(m.matrixWorld).invert();ray.copy(rc.ray).applyMatrix4(inv)
 let scale=offset.setFromMatrixColumn(m.matrixWorld,0).length()
 if(ray.distanceSqToPoint(geo.boundingSphere.center)>(geo.boundingSphere.radius+radius/scale)**2)continue
 let pos=geo.attributes.position
 for(let i=0;i<pos.count;i+=3){
 va.fromBufferAttribute(pos,i);vb.fromBufferAttribute(pos,i+1);vc.fromBufferAttribute(pos,i+2)
 edge(va,vb,m,scale);edge(vb,vc,m,scale);edge(vc,va,m,scale)
 }
 }
 return contact
}
export function intersect(p,d,a,limit=Infinity,radius=boltRadius){
 if(a.model){
 const h=meshContact(p,d,a,limit,radius)
 if(!h)return Infinity
 a.contact=h
 let local=a.model.body.worldToLocal(h.clone())
 a.headHit=local.y>1.63&&Math.abs(local.x)<(local.y>2.1?.59:.36)&&local.z>-.36
 a.lowHit=Math.abs(local.y-.85)<.155&&Math.abs(local.x)<.26
 return h.distanceTo(p)
 }

 let x=a.p.x-p.x,z=a.p.z-p.z,t=Infinity
 for(let [h,r] of [[.39,.42],[.84,.455],[1.31,.526],[1.81,.385]]){
 h*=.73;r=r*.73+radius;let y=a.p.y+h-p.y,b=x*d.x+y*d.y+z*d.z,k=r*r-x*x-y*y-z*z+b*b
 if(k>=0&&b+Math.sqrt(k)>=0){let u=Math.max(0,b-Math.sqrt(k));if(u<t){t=u;a.headHit=h>1.23;a.lowHit=!a.headHit&&Math.abs(p.y+d.y*u-a.p.y-.61)<.115&&Math.abs(x*d.z-z*d.x)<.19}}
 }
 return t
}
// Signed edge distance for both mirrored sectors of a gallery.
// The inner edge is circular and the two ends are radial cuts.
function gallery(p,upper){
 const angle=upper?1.27:.37
 return Math.min(Math.hypot(p.x,p.z)-(upper?21.4:19.9),Math.abs(p.z)*Math.cos(angle)-Math.abs(p.x)*Math.sin(angle))
}
const r=.25,head=1.51
export function motion(a,wish,jump,boost,dt){
 let {p,v}=a,old=p.y,ground=a.ground,speed=Math.hypot(v.x,v.z),moving=wish.lengthSq()>.01
 let max=15.5
 if(ground)a.grace=.088;else a.grace-=dt
 if(jump&&a.grace>0){v.y=12.9;a.grace=-1;a.ground=false;a.jumped=true}
 if(boost&&a.boost<=0){
 v.copy(boost).multiplyScalar(-30)
 a.impulse=.074
 a.boost=.66;a.grace=-1;a.ground=false;a.launched=true
 }
 a.boost-=dt
 speed=Math.hypot(v.x,v.z)
 let limit=Math.max(max,speed-dt*(a.ground?28:6))
 a.impulse=Math.max(0,(a.impulse||0)-dt);let acc=a.impulse>0?0:a.ground?170:moving?244:42
 let dx=wish.x*limit-v.x,dz=wish.z*limit-v.z,k=Math.min(1,acc*dt/(Math.hypot(dx,dz)||1))
 v.x+=dx*k;v.z+=dz*k
 const local=nearby(p)
 a.blocked=false
 for(let axis of ['x','z']){
 let other=axis==='x'?'z':'x',delta=v[axis]*dt,lo=axis+'0',hi=axis+'1',side0=other+'0',side1=other+'1'
 if(!delta)continue
 const before=p[axis]
 p[axis]+=delta
 if(arenaId.value===1&&p.y+head>3.92&&p.y<8){
 const upper=p.y>=4.999
 const rise=(upper?8:5)-p.y
 if(gallery(p,upper)>-r){
 if(a.ground&&v.y<=0&&rise<.555)p.y+=rise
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
 if(b.y1-p.y<.555&&v.y<=0&&a.ground){p.y=b.y1;continue}
 p[axis]=delta>0?b[lo]+pad-r:b[hi]-pad+r
 v[axis]=0;a.blocked=true
 }
 }
 p.x=clamp(p.x,-35.72,35.72);p.z=clamp(p.z,-30.72,30.72)
 if(arenaId.value===1){
 const radius=Math.hypot(p.x,p.z)
 if(radius>28.7){
 const x=p.x/radius,z=p.z/radius,out=Math.max(0,v.x*x+v.z*z)
 p.x=x*28.7;p.z=z*28.7;v.x-=out*x;v.z-=out*z;a.blocked=true
 }
 }
 let bottom=floor(p,r-.0001,local),top=25.42
 if(arenaId.value===1&&gallery(p,false)>-r){
 if(p.y+head<=3.921)top=3.92-head
 if(p.y>=4.999)bottom=Math.max(bottom,5)
 if(p.y>=7.999&&gallery(p,true)>-r)bottom=8
 }
 for(let b of local)if(b.y0>p.y+head-.002&&overlaps(b,p,r))top=Math.min(top,b.y0-head)
 if(v.y<=0)bottom=support(p,bottom,a.ground?.45:0);v.y-=32*dt;p.y+=dt*v.y
 if(p.y>top){p.y=top;v.y=Math.min(0,v.y)}
 a.ground=p.y<=bottom||(ground&&v.y<=0&&p.y-bottom<.34)
 if(a.ground){if(v.y< -8)a.landed=true;p.y=bottom;v.y=0}
 if(a.ground&&p.y>old)a.step+=p.y-old
 a.step=Math.min(.57,a.step)*Math.exp(-dt*18)
}
