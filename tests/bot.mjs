import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {controller,levels,styles,adaptiveSkill} from '../src/bot.js'
const V=(...p)=>new Vector3(...p)
function run(level,style,hidden=false,shift=false,behind=false){
 let seed=44
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const a={p:V(0,0,8),forward:V(),v:V(),step:0,ground:true,boost:0}
 const b={p:V(0,0,behind?16:-4),ground:true,dead:false,safe:0}
 let t=0,first=Infinity,shots=[],locked=false
 const brain=controller(level,style,{
 wall:()=>100,cast:()=>hidden,near:()=>false,
 motion:(a,w,j,boost)=>{assert.ok(Number.isFinite(w.x));assert.equal(boost,null)},
 fire:(a,p,d)=>{shots.push([t,...d.toArray()]);a.cd=.54},
 log:(event)=>{if(event==='aim')locked=true}
 })
 brain.spawn(a,0)
 for(let i=0;i<480;i++){
 t=i/120;a.cd-=1/120
 if(behind)b.p.copy(a.p).addScaledVector(a.forward,-8)
 if(locked&&shift)b.p.x=5
 brain.tick(a,b,t,1/120)
 if(brain.info().seen)first=Math.min(first,t)
 }
 assert.ok(first>=levels[level][1]-1e-6)
 if(hidden)assert.equal(first,Infinity)
 if(hidden||behind)assert.equal(shots.length,0)
 else assert.ok(shots.length>0)
 for(let i=1;i<shots.length;i++)assert.ok(shots[i][0]-shots[i-1][0]>=.54)
 brain.result(false,a,t)
 assert.equal(brain.info().streak,-1)
 return shots
}
const original=Math.random
try{
 for(let l=0;l<levels.length;l++)for(let s=0;s<styles.length;s++){
 run(l,s,true);run(l,s,false,false,true)
 assert.deepEqual(run(l,s)[0],run(l,s,false,true)[0])
 }
}finally{Math.random=original}
console.log('All bot styles and levels passed cover, blind spot, reaction, cooldown and committed shot checks')

// Hearing supplies a delayed bearing, never a firing solution through cover.
// Observed habits survive deaths but a new duel starts with an empty history.
for(const l of [0,1,2,3]){
 const a={p:V(0,0,8),forward:V(),v:V(),step:0,ground:true,boost:0}
 const b={p:V(0,0,-5),ground:true,dead:false,safe:0}
 let blocked=true
 const make=()=>controller(l,4,{wall:()=>100,cast:()=>blocked,near:()=>false,motion(){},fire(){assert.ok(!blocked)},log(){}})
 const brain=make()
 brain.spawn(a,0);brain.hear('shot',b.p,a,0)
 for(let i=0;i<60;i++){
 brain.tick(a,b,i/120,1/120)
 if(i/120<levels[l][1])assert.equal(brain.info().ready,0)
 }
 assert.equal(brain.info().ready,.54)
 assert.equal(brain.info().seen,false)
 blocked=false;b.p.y=6;a.cd=10
 for(let i=60;i<240;i++){
 b.p.copy(a.p).addScaledVector(a.forward,12);b.p.y=6
 brain.tick(a,b,i/120,1/120)
 }
 const high=brain.info().habits.high
 assert.equal(high>0,l>0)
 brain.spawn(a,2);assert.equal(brain.info().habits.high,high)
 assert.equal(make().info().habits.high,0)
}
console.log('Hearing delay, memory and reset passed')

// In an open lane, Maw should peel out of close range and shoot while circling.
try{
 let seed=42
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const a={p:V(0,0,6),v:V(),forward:V(),ground:true,boost:100,step:0}
 const b={p:V(),ground:true,dead:false,safe:0}
 let mid=0,lateral=0,shots=0
 const brain=controller(1,0,{wall:()=>100,cast:()=>false,near:()=>false,log(){},
 motion:(a,w,j,boost,dt)=>{
 a.v.copy(w).multiplyScalar(15.5);a.p.addScaledVector(a.v,dt)
 },
 fire:()=>{if(a.v.length()>10)shots++;a.cd=.54}})
 brain.spawn(a,0)
 for(let i=0;i<1200;i++){
 a.cd-=1/120;brain.tick(a,b,i/120,1/120)
 if(i<240)continue
 const r=a.p.length()
 if(r>=10&&r<=20)mid++
 if(Math.abs(a.p.x*a.v.z-a.p.z*a.v.x)>10*r)lateral++
 }
 assert.ok(mid>720&&lateral>640&&shots>1,JSON.stringify({mid,lateral,shots}))
 console.log('Mid-range orbit and moving shots passed')
}finally{Math.random=original}

const d=adaptiveSkill()
assert.equal(d.rating,1)
for(let i=0;i<25;i++)d.record(true)
assert.equal(d.rating,3)
for(let i=0;i<40;i++)d.record(false)
assert.equal(d.rating,0)
for(let i=0;i<10;i++)d.record(true)
const target=d.rating
for(let i=0;i<20;i++)d.record(i%2===0||i===19)
assert.ok(Math.abs(d.rating-target)<.01)
