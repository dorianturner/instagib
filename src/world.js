import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export const V=(...a)=>new T.Vector3(...a), pi=Math.PI, TAU=pi*2, sin=Math.sin, cos=Math.cos,clamp=T.MathUtils.clamp
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(76,1,.075,130),gl=new T.WebGLRenderer({canvas:document.querySelector('#screen'),antialias:true,powerPreference:'high-performance'})
export const group=(parent=scene)=>{let g=new T.Group;parent.add(g);return g}
const mats=new Map()
export function mat(col,lit=true){
 if(col.isMaterial)return col
 const key=col+':'+lit
 if(!mats.has(key))mats.set(key,lit?new T.MeshStandardMaterial({color:col,roughness:.52,metalness:.11}):new T.MeshBasicMaterial({color:col}))
 return mats.get(key)
}
export function mesh(parent,geo,col,x=0,y=0,z=0,lit=true){
 let m=new T.Mesh(geo,mat(col,lit));parent.add(m);m.position.set(x,y,z);return m
}
const bead=new T.SphereGeometry(1,8,5),sphere=new T.SphereGeometry(1,16,10),pipe=new T.CylinderGeometry(1,1,1,16)
export function ball(g,c,x,y,z,r,lit=true){let m=mesh(g,r<.05?bead:sphere,c,x,y,z,lit);m.scale.setScalar(r);return m}
export function tube(g,c,x,y,z,r,h,lit=true){let m=mesh(g,pipe,c,x,y,z,lit);m.scale.set(r,h,r);return m}
export function ring(g,c,x,y,z,r,w,flat=true,lit=false){
 let m=mesh(g,new T.TorusGeometry(r,w,r<.5?5:w<.09?5:7,r>3?Math.min(108,Math.ceil(40+6*r)):r<.3?20:r<.5?28:40),c,x,y,z,lit);if(flat)m.rotation.x=pi/2;return m
}
export function texture(n,draw){
 let c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
const flare=texture(128,c=>{let f=c.createRadialGradient(64,64,0,64,64,64);['#fff','#ffffff70','#ffffff22','#ffffff00'].forEach((s,i)=>f.addColorStop([0,.18,.48,1][i],s));c.fillStyle=f;c.fillRect(0,0,128,128)})
export function glow(g,col,x,y,z,s){
 let m=new T.Sprite(new T.SpriteMaterial({map:flare,color:col,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));g.add(m);m.position.set(x,y,z);m.scale.setScalar(s);return m
}
const shade=new T.MeshBasicMaterial({map:flare,transparent:true,color:0x10212c,opacity:.95,depthWrite:false})
export function shadow(g,x,z,s,y=.012){let m=mesh(g,new T.PlaneGeometry(s,s),shade,x,y,z);m.rotation.x=-pi/2;return m}
export const teal=0x75fff3,gold=0xd78b46,red=0xff224c,ink=0x102634,stone=0xf1debb
export const blocks=[]

export const arenaId={value:0}
