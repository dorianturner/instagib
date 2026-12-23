import assert from 'node:assert/strict'
import {Vector3,Ray} from 'three'
import {steer} from '../src/steer.js'
import {gravity,boostCooldown} from '../src/arenas.js'
import {controller} from '../src/bot.js'
const V=(...p)=>new Vector3(...p)
function sample(warmup,launch,strafe,seed){
 let hits=0,shots=0
 const a={p:V(0,0,14),forward:V(),v:V(),step:0,ground:true,boost:0}
 const b={p:V(),ground:true,safe:0,dead:false}

 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const brain=controller(1,0,{warmup,wall:()=>100,cast:()=>false,near:()=>false,log(){},
 motion(a,w,j,l,dt){steer(a,w,dt);a.p.addScaledVector(a.v,dt)},
 fire(a,p,d){
 a.cd=.54
 if(launch&&b.ground)return
 shots++
 const ray=new Ray(p,d)
 if([[.39,.42],[.84,.455],[1.31,.526],[1.81,.385]].some(([y,r])=>ray.distanceSqToPoint(b.p.clone().add(V(0,y*.6205,0)))<(.6205*r+.048)**2))hits++
 }})
 brain.spawn(a,0)
 for(let i=0;i<120*150;i++){
 const t=i/120,u=t%(2*launch/gravity+.24)
 b.p.set(strafe?7*Math.sin(t*1.58):0,Math.max(0,u*(launch-.5*gravity*u)),0)
 b.ground=b.p.y===0
 a.cd-=1/120;brain.tick(a,b,t,1/120)
 }
 return [hits,shots]
}
const original=Math.random
try{
 for(const args of [[0,true],[13,true],[25,false],[25,true]]){
 // Movement plans consume randomness on different schedules. Pair the
 // same seed set so a single sequence of dodges cannot decide the test.
 const total=warmup=>{
 let hits=0,shots=0
 for(let seed=1000;seed<1032;seed++){
 const [h,s]=sample(warmup,...args,seed)
 hits+=h;shots+=s
 }
 return [hits,shots]
 }
 const old=total(false),buff=total(true)
 console.log(args,old,buff)
 if(!args[0])assert.deepEqual(buff,old)
 else assert.ok(buff[0]/buff[1]>old[0]/old[1]+.015&&buff[0]/buff[1]<.7)
 }
}finally{Math.random=original}

// Observe a high rival from an already airborne position. Require repeated
// launches on descent, with neither free boosts nor launches into a low roof.
function hover(surface,clearance,ground){
 const a={p:V(0,8,14),forward:V(),v:V(0,-6,0),step:0,ground:false,boost:0,cd:100}
 const b={p:V(0,11,0),ground,safe:0,dead:false}
 let launches=0
 const brain=controller(1,0,{
 wall:(p,d)=>d.y===1?clearance:100,cast:()=>false,near:()=>surface,log(){},fire(){},
 motion(a,w,j,l,dt){
 if(l){
 assert.ok(a.boost<=0&&l.y<0&&Math.abs(l.length()-1)<1e-6)
 a.boost=boostCooldown;launches++
 }
 a.boost-=dt
 }})
 brain.spawn(a,0)
 for(let i=0;i<480;i++)brain.tick(a,b,i/120,1/120)
 return launches
}
assert.ok(hover(true,18,false)>=3)
assert.equal(hover(false,18,false),0)
assert.equal(hover(true,2,false),0)
assert.ok(hover(true,18,true)<=1)
