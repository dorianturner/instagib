import assert from 'node:assert/strict'
import {Vector3,Ray} from 'three'
import {controller} from '../src/bot.js'
const V=(...p)=>new Vector3(...p)
function sample(warmup,launch,strafe){
 let hits=0,shots=0
 const a={p:V(0,0,14),forward:V(),v:V(),step:0,ground:true,boost:0}
 const b={p:V(),ground:true,safe:0,dead:false}
 let seed=335
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const brain=controller(1,0,{warmup,wall:()=>100,cast:()=>false,near:()=>false,log(){},
 motion(a,w,j,l,dt){a.v.copy(w).multiplyScalar(15.5);a.p.addScaledVector(a.v,dt)},
 fire(a,p,d){
 a.cd=.54
 if(launch&&b.ground)return
 shots++
 const ray=new Ray(p,d)
 if([[.39,.42],[.84,.455],[1.31,.526],[1.81,.385]].some(([y,r])=>ray.distanceSqToPoint(b.p.clone().add(V(0,y*.73,0)))<(.73*r+.048)**2))hits++
 }})
 brain.spawn(a,0)
 for(let i=0;i<120*150;i++){
 const t=i/120,u=t%(launch/16+.24)
 b.p.set(strafe?7*Math.sin(t*1.58):0,Math.max(0,u*(launch-16*u)),0)
 b.ground=b.p.y===0
 a.cd-=1/120;brain.tick(a,b,t,1/120)
 }
 return [hits,shots]
}
const original=Math.random
try{
 for(const args of [[0,true],[13,true],[25,false],[25,true]]){
 const old=sample(false,...args),buff=sample(true,...args)
 console.log(args,old,buff)
 if(!args[0])assert.deepEqual(buff,old)
 else assert.ok(buff[0]/buff[1]>old[0]/old[1]+.04&&buff[0]/buff[1]<.7)
 }
}finally{Math.random=original}
