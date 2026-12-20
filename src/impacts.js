import {castStone,patch} from './surface'
import * as T from 'three'
import {scene,V,texture} from './world'
const mark=texture(128,c=>{
 c.translate(64,64)
 let g=c.createRadialGradient(0,0,1,0,0,58)
 g.addColorStop(0,'#0a0605');g.addColorStop(.35,'#190c0ae5');g.addColorStop(1,'#23160c00')
 c.fillStyle=g;c.fillRect(-64,-64,128,128)
 for(let j=0;j<18;j++){
 c.rotate(1.37);c.strokeStyle=j%4?'#100808cc':'#ffd78d';c.lineWidth=1+Math.random()*3;c.beginPath();c.moveTo(0,0);c.lineTo(18,4);c.lineTo(24+Math.random()*35,-4);c.stroke()
 }
})
function instances(geo,mat){
 let m=new T.InstancedMesh(geo,mat,512);m.count=0;m.frustumCulled=false;scene.add(m);return m
}
let marks=instances(new T.PlaneGeometry(.55,.55),new T.MeshBasicMaterial({map:mark,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})),shafts=instances(new T.CylinderGeometry(.013,.017,.62,6),new T.MeshBasicMaterial({color:0x4a261c})),tails=instances(new T.CylinderGeometry(.037,.021,.144,4),new T.MeshBasicMaterial({color:0xe5a454}))
const temp=new T.Object3D(),ray=new T.Raycaster()
let cursor=0
const ringing=[],shaftAxis=V(0,1,0),bend=V()
export function settleBolts(dt){
 for(let i=ringing.length-1;i>=0;i--){
 const f=ringing[i]
 f.t+=dt
 const offset=f.t>.32?0:.105*Math.sin(106*f.t)*Math.exp(-13*f.t)
 bend.copy(f.axis).addScaledVector(f.cross,offset).normalize()
 for(const m of [shafts,tails]){
 temp.position.copy(f.p).addScaledVector(bend,m===shafts?-.29:-.55)
 temp.quaternion.setFromUnitVectors(shaftAxis,bend);temp.updateMatrix()
 m.setMatrixAt(f.id,temp.matrix);m.instanceMatrix.addUpdateRange(f.id*16,16);m.instanceMatrix.needsUpdate=true
 }
 if(f.t>.32)ringing.splice(i,1)
 }
}
export function clean(){spots.length=0;ringing.length=0;cursor=0;used=0;stains.setDrawRange(0,0);for(let m of [marks,shafts,tails])m.count=0}
function set(m,p,axis,d){
 temp.position.copy(p);temp.quaternion.setFromUnitVectors(axis,d);temp.updateMatrix()
 m.setMatrixAt(cursor%512,temp.matrix);m.instanceMatrix.addUpdateRange((cursor%512)*16,16);m.count=Math.min(512,cursor+1);m.instanceMatrix.needsUpdate=true
}
export function lodge(p,d,h=castStone(p,d,110)){
 if(!h)return
 let n=h.normal
 set(marks,h.point.clone().addScaledVector(n,.005),V(0,0,1),n)
 set(shafts,h.point.clone().addScaledVector(d,-.29),V(0,1,0),d)
 set(tails,h.point.clone().addScaledVector(d,-.55),V(0,1,0),d)
 const cross=V().crossVectors(d,Math.abs(d.y)>.9?V(1,0,0):shaftAxis).normalize()
 ringing.push({id:cursor%512,p:h.point,axis:d.clone(),cross,t:0})
 cursor++
}
export const count=()=>cursor

// A single persistent triangle buffer for the match. Clip each splat to its receiving surface.
const blood=texture(512,(c,n)=>{
 c.translate(n/2,n/2)
 function drop(x,y,r,h,a){
 c.fillStyle=Math.random()<.23?'#820719':'#440516'
 c.beginPath();c.ellipse(x,y,r,h,a,0,Math.PI*2);c.fill()
 }
 for(let j=0;j<610;j++){
 let a=Math.random()*6.283,d=Math.random()**1.6*210,r=.8+Math.random()**3*22*(1-d/230)
 drop(Math.cos(a)*d,Math.sin(a)*d*.72,r*(1+d/90),r,a)
 }
 for(let j=0;j<16;j++){
 let a=Math.random()*6.283
 for(let i=0;i<18;i++){
 let d=40+i*10
 drop(Math.cos(a)*d,Math.sin(a)*d*.68,Math.random()*13+2,1+Math.random()*4*(1-i/18),a)
 }
 }
})
const stains=new T.BufferGeometry(),capacity=60000
let used=0
for(let [name,size] of [['position',3],['uv',2]])stains.setAttribute(name,new T.BufferAttribute(new Float32Array(capacity*size),size).setUsage(T.DynamicDrawUsage))
stains.setDrawRange(0,0)
const puddles=new T.Mesh(stains,new T.MeshBasicMaterial({map:blood,transparent:true,opacity:.87,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}))
puddles.frustumCulled=false;scene.add(puddles)
export const bloodVertices=()=>used
const spots=[]
export function bloody(p){return spots.some(s=>s.p.distanceToSquared(p)<s.r)}
// Clip the local triangles against six planes in decal coordinates. A
// triangle clipped by a box has at most nine vertices. Reuse both lists.
const poly=()=>Array.from({length:12},()=>V())
const input=poly(),output=poly(),local=new T.Quaternion(),origin=V(),forward=V(0,0,1)
const xyz=stains.attributes.position,uv=stains.attributes.uv
let width=0
function vertex(v){
 origin.copy(v).applyQuaternion(temp.quaternion).add(temp.position)
 xyz.setXYZ(used,origin.x,origin.y,origin.z)
 uv.setXY(used++,.5+v.x/width,.5+v.y/width)
}
function project(a,b,c){
 let src=input,dst=output,n=3
 src[0].subVectors(a,temp.position).applyQuaternion(local)
 src[1].subVectors(b,temp.position).applyQuaternion(local)
 src[2].subVectors(c,temp.position).applyQuaternion(local)
 for(let plane=0;plane<6;plane++){
 const key=plane<2?'z':plane<4?'x':'y',sign=plane%2?-1:1
 const edge=plane<2?.19:width*.5
 let prev=src[n-1],d=prev[key]*sign-edge,m=0
 for(let i=0;i<n;i++){
 const curr=src[i],e=curr[key]*sign-edge
 if((d<=0)!==(e<=0))dst[m++].lerpVectors(prev,curr,d/(d-e))
 if(e<=0)dst[m++].copy(curr)
 prev=curr;d=e
 }
 if(m<3)return
 n=m
 const swap=dst;dst=src;src=swap
 }
 if(used+(n-2)*3>capacity)return
 for(let j=2;j<n;j++){vertex(src[0]);vertex(src[j-1]);vertex(src[j])}
}
function stain(h,w){
 if(!h||used>=capacity)return
 const p=h.point,n=h.normal,start=used
 width=w
 temp.position.copy(p);temp.quaternion.setFromUnitVectors(forward,n);temp.rotateZ(Math.random()*Math.PI*2)
 local.copy(temp.quaternion).invert()
 patch(p,Math.hypot(.71*w,.19),n,project)
 if(used===start)return
 xyz.addUpdateRange(start*3,(used-start)*3);uv.addUpdateRange(start*2,(used-start)*2)
 xyz.needsUpdate=uv.needsUpdate=true
 if(spots.length>=96)spots.shift()
 spots.push({p:p.clone(),r:w*w*.12})
 stains.setDrawRange(0,used)
}
export function splatter(p,d,run){
 stain(castStone(p,V(0,-1,0),30),4+Math.random()*1.35)
 let hit=castStone(p,d,7)
 if(hit&&hit.normal.y<.85){stain(hit,3.7);run?.(hit)}
 for(let j=0;j<3;j++){
 let q=d.clone().multiplyScalar(.55+Math.random()).addScaledVector(V().randomDirection(),.61)
 q.y-=.63;stain(castStone(p,q.normalize(),5),.93+Math.random()*1.4)
 }
}
