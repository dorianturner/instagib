import assert from 'node:assert/strict'
import {steer,cadence,hop,pressJump,hopLimit} from '../src/steer.js'
import {runSpeed,gravity} from '../src/arenas.js'
import {recorder,poseAt,closest,timeline,shotAt} from '../src/replay.js'
const close=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' vs '+b)
// Fly flat hops at full speed. offset is the press time relative to landing.
function run(offset,hz,{mash=false,hops=6,speed=runSpeed}={}){
 const a={ground:true,v:{x:speed,y:0,z:0},impulse:0},dt=1/hz,air=2*12.9/gravity
 let good=0
 pressJump(a);cadence(a,dt);hop(a);a.ground=false
 for(let n=0;n<hops;n++){
 let t=0,pressed=false,nextMash=0
 while(true){
 if(!pressed&&offset!==null&&t>=air+offset){pressJump(a);pressed=true}
 if(mash&&t>=nextMash){pressJump(a);nextMash+=.09}
 a.ground=t>=air
 cadence(a,dt)
 if(a.ground&&(offset===null||mash||pressed)){good+=hop(a);a.ground=false;break}
 steer(a,{x:1,z:0},dt)
 t+=dt
 }
 }
 return {good,speed:Math.hypot(a.v.x,a.v.z)}
}
for(const hz of [120,144,240]){
 for(const offset of [-.05,0,.03]){
 const r=run(offset,hz)
 assert.equal(r.good,6)
 assert.ok(r.speed>runSpeed+2&&r.speed<=hopLimit+1e-9)
 }
 for(const offset of [-.11,.11]){
 const r=run(offset,hz)
 assert.equal(r.good,0);close(r.speed,runSpeed)
 }
 // Holding or mashing Space never earns speed.
 assert.equal(run(null,hz).good,0)
 assert.equal(run(null,hz,{mash:true}).good,0)
}
// A rocket launch above the limit is never increased.
const fast={ground:true,contact:0,tap:0,v:{x:30,y:0,z:0}}
assert.ok(hop(fast));close(fast.v.x,30)
const still={ground:true,contact:0,tap:0,v:{x:2,y:0,z:0}}
assert.equal(hop(still),false)

// Pose recording, respawn cuts, ring wrap and hit alignment.
const tape=recorder(50),actor=x=>({p:{x,y:0,z:0},v:{x:10,y:0,z:0},forward:{x:0,z:1},ground:true,dead:0})
for(let i=0;i<120;i++)tape.record(i/60,[actor(i/6),actor(i<100?0:20)])
const frames=tape.copy(0)
assert.equal(frames.length,50)
close(poseAt(frames,0,1.505).p[0],15.05,1e-4)
assert.equal(poseAt(frames,1,1.66).p[0],20)
close(closest(frames,0,{x:17,y:1,z:0},1.5),1.7,.01)
tape.clear();assert.equal(tape.copy(0).length,0)
for(const length of [.4,6,40,140]){
 const line=timeline(length)
 let last=0
 for(let t=0;t<=line.total;t+=.01){
 const s=shotAt(t,length,line)
 assert.ok(s.bolt>=last-1e-9&&s.bolt<=length+1e-9&&s.eye>=0&&s.eye<=s.bolt&&s.time<=0)
 last=s.bolt
 }
 assert.ok(line.total<3.5);close(last,length)
}

// Every item is available at once, choices persist and bad saves are ignored.
const store=new Map()
globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
store.set('vesper.armoury',JSON.stringify({totals:{Kill:3},equipped:{trail:2,finish:77,death:'x'}}))
const c=await import('../src/cosmetics.js')
assert.equal(c.choice('trail').name,'Venom');assert.equal(c.choice('finish').name,'Relic');assert.equal(c.choice('death').name,'Shatter')
for(const [kind,items] of Object.entries(c.shelves))items.forEach((item,i)=>{c.equip(kind,i);assert.equal(c.choice(kind),item)})
c.equip('trail',99);assert.equal(c.choice('trail').name,'Sunlance')
assert.deepEqual(c.look(),[4,3])
const again=await import('../src/cosmetics.js?reload')
assert.equal(again.choice('finish').name,'Bloodglass');assert.deepEqual(again.look(),[4,3])
assert.equal(c.readLook([99,'x']).trail.name,'Ember');assert.equal(c.readLook().death.name,'Shatter')
console.log('Momentum hop timing, replay capture and cosmetics passed')
