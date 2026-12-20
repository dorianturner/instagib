import {scene,V,arenaId} from './world'
import {Ray} from 'three'
// Compact static triangle index. Keep positions in the renderer's own buffers.
// Each cell holds triangle offsets, avoiding a retained JS object per face/vertex.
const grids=[],down=V(0,-1,0),ray=new Ray(),temp=V(),hit=V(),a=V(),b=V(),c=V()
const key=(x,z)=>Math.floor(x)*128+Math.floor(z)
let grid,stamp=0
export function indexStone(){
 grid=grids[arenaId.value]
 if(grid)return
 const meshes=scene.getObjectByName('masonry').children
 const count=meshes.reduce((n,m)=>n+m.geometry.index.count/3,0)
 const cells=new Map(),meshId=new Uint16Array(count),offset=new Uint32Array(count)
 const min=new Float32Array(count),max=new Float32Array(count),seen=new Float64Array(count)
 grid=grids[arenaId.value]={cells,meshes,meshId,offset,min,max,seen}
 let id=0
 for(let j=0;j<meshes.length;j++){
 const geo=meshes[j].geometry,idx=geo.index.array,pos=geo.attributes.position
 for(let i=0;i<idx.length;i+=3,id++){
 meshId[id]=j;offset[id]=i
 a.fromBufferAttribute(pos,idx[i]);b.fromBufferAttribute(pos,idx[i+1]);c.fromBufferAttribute(pos,idx[i+2])
 min[id]=Math.min(a.y,b.y,c.y);max[id]=Math.max(a.y,b.y,c.y)
 const hiX=Math.max(a.x,b.x,c.x),hiZ=Math.max(a.z,b.z,c.z)
 for(let x=Math.floor(Math.min(a.x,b.x,c.x));x<=hiX;x++)
 for(let z=Math.floor(Math.min(a.z,b.z,c.z));z<=hiZ;z++){
 const k=x*128+z
 let cell=cells.get(k)
 if(!cell)cells.set(k,cell=[])
 cell.push(id)
 }
 }
 }
 for(const [k,ids] of cells)cells.set(k,new Uint32Array(ids))
}
function load(id){
 const geo=grid.meshes[grid.meshId[id]].geometry,i=grid.offset[id]
 const pos=geo.attributes.position.array,indices=geo.index.array
 a.fromArray(pos,indices[i]*3);b.fromArray(pos,indices[i+1]*3);c.fromArray(pos,indices[i+2]*3)
}
export function support(p,base,step,clearance){
 const y=Math.min(clearance,p.y+step+.002)
 if(!arenaId.value&&y>=19.08*1.6&&p.x*p.x+(Math.abs(p.z)-18*1.4)**2<=7.1*1.4**2)base=Math.max(base,19.08*1.6)
 stamp++
 const {cells,min,max,seen}=grid
 const x0=p.x-.157,z0=p.z-.157,x1=p.x+.157,z1=p.z+.157,minY=p.y-.68
 for(let ix=Math.floor(x0);ix<=x1;ix++)for(let iz=Math.floor(z0);iz<=z1;iz++){
 const cell=cells.get(ix*128+iz)
 if(!cell)continue
 for(let i=0;i<cell.length;i++){
 const id=cell[i]
 if(max[id]<minY||max[id]<=base||min[id]>y||seen[id]===stamp)continue
 seen[id]=stamp
 load(id)
 if(Math.max(a.x,b.x,c.x)<x0||Math.min(a.x,b.x,c.x)>x1||
 Math.max(a.z,b.z,c.z)<z0||Math.min(a.z,b.z,c.z)>z1)continue
 for(let j=0;j<9&&base<max[id];j++){
 ray.set(temp.set(p.x+((j%3)-1)*.157,y,p.z+(Math.floor(j/3)-1)*.157),down)
 if(ray.intersectTriangle(a,b,c,false,hit)&&hit.y>base)base=hit.y
 }
 }
 }
 return base
}
// Reject by the ray's vertical span *inside* each cell. Mark a triangle
// visited only after that test, as it may overlap the ray in a later cell.
export function castStone(p,d,range,any=false){
 ray.set(p,d);stamp++
 const {cells,min,max,seen}=grid
 let ix=Math.floor(p.x),iz=Math.floor(p.z),sx=Math.sign(d.x),sz=Math.sign(d.z)
 const dx=sx?Math.abs(1/d.x):Infinity,dz=sz?Math.abs(1/d.z):Infinity
 let tx=sx?(ix+(sx>0?1:0)-p.x)/d.x:Infinity,tz=sz?(iz+(sz>0?1:0)-p.z)/d.z:Infinity
 let best=range,face=-1
 for(let entry=0;entry<=best;){
 const cell=cells.get(ix*128+iz)
 if(cell){
 const from=p.y+entry*d.y,to=p.y+Math.min(tx,tz,best)*d.y
 const lo=Math.min(from,to)-.00001,hi=Math.max(from,to)+.00001
 for(let i=0;i<cell.length;i++){
 const id=cell[i]
 if(max[id]<lo||min[id]>hi||seen[id]===stamp)continue
 seen[id]=stamp;load(id)
 if(ray.intersectTriangle(a,b,c,false,hit)){
 const u=hit.distanceToSquared(p)
 if(u<=best*best){
 if(any)return true
 best=Math.sqrt(u);face=id
 }
 }
 }
 }
 if(tx<tz){ix+=sx;entry=tx;tx+=dx}else{iz+=sz;entry=tz;tz+=dz}
 }
 if(face<0)return null
 load(face)
 const n=V().subVectors(b,a).cross(temp.subVectors(c,a)).normalize()
 if(n.dot(d)>0)n.negate()
 return {point:p.clone().addScaledVector(d,best),normal:n,kind:grid.meshes[grid.meshId[face]].material.userData.kind}
}
export function near(p,d){return !!castStone(p,d,35,true)}

const ab=V(),ac=V()
export function patch(p,r,n,visit){
 stamp++
 const {cells,min,max,seen}=grid
 for(let x=Math.floor(p.x-r);x<=p.x+r;x++)
 for(let z=Math.floor(p.z-r);z<=p.z+r;z++){
 const cell=cells.get(key(x,z))
 if(!cell)continue
 for(let i=0;i<cell.length;i++){
 const id=cell[i]
 if(seen[id]===stamp||max[id]<p.y-r||min[id]>p.y+r)continue
 seen[id]=stamp;load(id)
 if(ab.subVectors(b,a).cross(ac.subVectors(c,a)).normalize().dot(n)<.5)continue
 visit(a,b,c)
 }
 }
}
