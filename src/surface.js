import {scene,V,arenaId} from './world'
import {Raycaster} from 'three'
// Index the rendered static triangles by horizontal cell for landing and short casts.
let grid
const grids=[],down=V(0,-1,0),rc=new Raycaster(),temp=V(),hit=V()
const key=(x,z)=>Math.floor(x)*128+Math.floor(z)
export function indexStone(){
 grid=grids[arenaId.value]
 if(grid)return
 grid=grids[arenaId.value]=new Map()
 const arch=scene.getObjectByName('masonry')
 for(let m of arch.children){
 let attr=m.geometry.attributes.position,idx=m.geometry.index.array
 const points=Array.from({length:attr.count},(_,i)=>V().fromBufferAttribute(attr,i))
 for(let i=0;i<idx.length;i+=3){
 let a=points[idx[i]],b=points[idx[i+1]],c=points[idx[i+2]]
 let tri={a,b,c,kind:m.material.userData.kind,visit:0,max:Math.max(a.y,b.y,c.y),min:Math.min(a.y,b.y,c.y)}
 for(let x=Math.floor(Math.min(a.x,b.x,c.x));x<=Math.max(a.x,b.x,c.x);x++)
 for(let z=Math.floor(Math.min(a.z,b.z,c.z));z<=Math.max(a.z,b.z,c.z);z++){
 let k=key(x,z)
 if(!grid.has(k))grid.set(k,[])
 grid.get(k).push(tri)
 }
 }
 }
}
export function support(p,base,step,clearance){
 // Never step onto trim that would put the head inside a solid.
 let y=Math.min(clearance,p.y+step+.002)
 // A chandelier has a connected load-bearing frame across both rings.
 if(!arenaId.value)for(let z of [-18,18])if(y>=19.08&&p.x*p.x+(p.z-z)**2<=7.1)base=Math.max(base,19.08)
 // Visit each face once for the entire footprint. Most faces can be
 // rejected by height before any of the nine landing probes are needed.
 stamp++
 const x0=p.x-.185,z0=p.z-.185,x1=p.x+.185,z1=p.z+.185
 const minY=p.y-.68
 for(let ix=Math.floor(x0);ix<=x1;ix++)for(let iz=Math.floor(z0);iz<=z1;iz++){
 const cell=grid.get(ix*128+iz)
 if(!cell)continue
 for(const t of cell){
 if(t.max<minY||t.max<=base||t.min>y||t.visit===stamp)continue
 t.visit=stamp
 const {a,b,c}=t
 if(Math.max(a.x,b.x,c.x)<x0||Math.min(a.x,b.x,c.x)>x1||
 Math.max(a.z,b.z,c.z)<z0||Math.min(a.z,b.z,c.z)>z1)continue
 for(let j=0;j<9&&base<t.max;j++){
 rc.ray.set(temp.set(p.x+((j%3)-1)*.185,y,p.z+(Math.floor(j/3)-1)*.185),down)
 if(rc.ray.intersectTriangle(a,b,c,false,hit)&&hit.y>base)base=hit.y
 }
 }
 }
 return base
}
// Traverse only the cells along a shot; no scene-wide mesh raycasts.
let stamp=0
export function castStone(p,d,range){
 rc.ray.set(p,d);stamp++
 let ix=Math.floor(p.x),iz=Math.floor(p.z),sx=Math.sign(d.x),sz=Math.sign(d.z)
 const dx=sx?Math.abs(1/d.x):Infinity,dz=sz?Math.abs(1/d.z):Infinity
 let tx=sx?(ix+(sx>0?1:0)-p.x)/d.x:Infinity,tz=sz?(iz+(sz>0?1:0)-p.z)/d.z:Infinity
 let best=range,face=null
 for(let entry=0;entry<=best;){
 let cells=grid.get(ix*128+iz)
 if(cells)for(let t of cells){
 if(t.visit===stamp)continue
 t.visit=stamp
 if(rc.ray.intersectTriangle(t.a,t.b,t.c,false,hit)){
 let u=hit.distanceToSquared(p)
 if(u<=best*best){best=Math.sqrt(u);face=t}
 }
 }
 if(tx<tz){ix+=sx;entry=tx;tx+=dx}else{iz+=sz;entry=tz;tz+=dz}
 }
 if(!face)return null
 let n=V().subVectors(face.b,face.a).cross(temp.subVectors(face.c,face.a)).normalize()
 if(n.dot(d)>0)n.negate()
 return {point:p.clone().addScaledVector(d,best),normal:n,kind:face.kind}
}
export function near(p,d){return !!castStone(p,d,35)}


// Local triangle soup for projecting stains without visiting the whole arena.
export function patch(p,r,n,visit){
 stamp++
 let ab=V(),ac=V()
 for(let x=Math.floor(p.x-r);x<=p.x+r;x++)
 for(let z=Math.floor(p.z-r);z<=p.z+r;z++)
 for(let t of grid.get(key(x,z))||[]){
 if(t.visit===stamp||t.max<p.y-r||t.min>p.y+r)continue
 t.visit=stamp
 if(ab.subVectors(t.b,t.a).cross(ac.subVectors(t.c,t.a)).normalize().dot(n)<.5)continue
 visit(t.a,t.b,t.c)
 }
}
