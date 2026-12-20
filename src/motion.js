import {Raycaster,Matrix4,Ray,Vector3} from 'three'
import {support,castStone} from './surface'
import {V,blocks,clamp} from './world'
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
export function floor(p,r=.25){
 let h=0
 for(let b of blocks)if(overlaps(b,p,r)&&p.y+.01>=b.y1)h=Math.max(h,b.y1)
 return h
}
export function wall(p,d){
 let t=d.y<0?-p.y/d.y:100
 t=Math.min(t,100)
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
 let geo=m.geometry
 if(!geo.boundingSphere)geo.computeBoundingSphere()
 inv.copy(m.matrixWorld).invert();ray.copy(rc.ray).applyMatrix4(inv)
 let scale=new Vector3().setFromMatrixColumn(m.matrixWorld,0).length()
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
const r=.25,head=1.51
export function motion(a,wish,jump,boost,dt){
 let {p,v}=a,old=p.y,ground=a.ground,speed=Math.hypot(v.x,v.z),moving=wish.lengthSq()>.01
 let max=a.i<0?15.5:10.7+a.i*.72
 if(ground)a.grace=.088;else a.grace-=dt
 if(jump&&a.grace>0){v.y=12.9;a.grace=-1;a.ground=false;a.jumped=true}
 if(boost&&a.boost<=0){
 if(a.i===-1){
 v.copy(boost).multiplyScalar(-30)
 a.impulse=.074
 }else{
 let d=moving?wish:a.forward
 v.x=v.x*.24+d.x*20.6;v.z=v.z*.24+d.z*20.6
 v.y=23.6+Math.max(0,v.y)*.22
 }
 a.boost=.66;a.grace=-1;a.ground=false;a.launched=true
 }
 a.boost-=dt
 speed=Math.hypot(v.x,v.z)
 let limit=Math.max(max,speed-dt*(a.ground?28:6))
 a.impulse=Math.max(0,(a.impulse||0)-dt);let acc=a.impulse>0?0:a.ground?170:moving?244:42
 let dx=wish.x*limit-v.x,dz=wish.z*limit-v.z,k=Math.min(1,acc*dt/(Math.hypot(dx,dz)||1))
 v.x+=dx*k;v.z+=dz*k
 a.blocked=false
 for(let axis of ['x','z']){
 let other=axis==='x'?'z':'x',delta=v[axis]*dt,lo=axis+'0',hi=axis+'1',side0=other+'0',side1=other+'1'
 if(!delta)continue
 p[axis]+=delta
 for(let b of blocks){
 if(p.y>=b.y1-.001||p.y+head<=b.y0+.001||p[other]+r<=b[side0]+.00001||p[other]-r>=b[side1]-.00001||p[axis]+r<=b[lo]||p[axis]-r>=b[hi])continue
 let pad=inset(b,other,p[other])
 if(p[axis]+r<=b[lo]+pad||p[axis]-r>=b[hi]-pad)continue
 if(b.y1-p.y<.555&&v.y<=0&&a.ground){p.y=b.y1;continue}
 p[axis]=delta>0?b[lo]+pad-r:b[hi]-pad+r
 v[axis]=0;a.blocked=true
 }
 }
 p.x=clamp(p.x,-35.72,35.72);p.z=clamp(p.z,-30.72,30.72)
 let bottom=floor(p,r-.0001),top=25.42
 for(let b of blocks)if(b.y0>p.y+head-.002&&overlaps(b,p,r))top=Math.min(top,b.y0-head)
 if(v.y<=0)bottom=support(p,bottom,a.ground?.45:0);v.y-=32*dt;p.y+=dt*v.y
 if(p.y>top){p.y=top;v.y=Math.min(0,v.y)}
 a.ground=p.y<=bottom||(ground&&v.y<=0&&p.y-bottom<.34)
 if(a.ground){if(v.y< -8)a.landed=true;p.y=bottom;v.y=0}
 if(a.ground&&p.y>old)a.step+=p.y-old
 a.step=Math.min(.57,a.step)*Math.exp(-dt*18)
}
