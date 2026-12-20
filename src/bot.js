// The controller receives observations, never keyboard or mouse state.
// All distances are arena units and durations are simulation seconds.
import {player,gravity,boostCooldown,launchSpeed,width,height as scaleY} from './arenas.js'
import {Vector3} from 'three'
const V=(...p)=>new Vector3(...p)
const up=V(0,1,0),clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
const rand=(a,b)=>a+Math.random()*(b-a),sign=()=>Math.random()<.5?-1:1
export const levels=[
 // reaction, tracking frequency, angular speed, error, prediction, movement, learning
 ['Apprentice',.35,9,4,.64,.53,.23,0],
 ['Duelist',.26,14,6,.36,.77,.54,.28],
 ['Knight',.19,19,8,.24,.88,.78,.49],
 ['Revenant',.15,24,10,.16,.94,.96,.66]
]
// Share one continuous estimate across opponents and rematches in this session.
// Target four bot kills per five player kills. Only adjust future decisions.
const targetShare=1/(1+.8)
export function adaptiveSkill(){
 let rating=1,rounds=0
 return {
   get rating(){return rating},
   record(playerKill){
     const step=.19+.24*Math.exp(-rounds++/9)
     rating=clamp(rating+step*(Number(playerKill)-targetShare),0,3)
   }
 }
}
export const styles=[
 // name, spacing, aggression, air, cover, patience, feints, trim
 ['Maw',14,1,.45,.22,.25,.23,0xff3c37],
 ['Vesper',14,.58,1,.24,.56,.45,0xff89c8],
 ['Wraith',15,.44,.52,1,.68,.65,0xa78cff],
 ['Rook',18,.29,.66,.83,.8,.28,0xffbd59],
 ['Thorn',15,.42,.43,.84,.63,1,0xff6186],
 ['Havoc',13,.95,.96,.11,.08,.53,0xff7524],
 ['The Saint',17,.35,.28,.61,1,.19,0xffeed0]
]
const routes=[V(0,0,0)]
for(const k of [-1,1]){
 routes.push(V(0,0,k*22),V(17*k,5.6,0),V(29*k,8.6,0),V(0,19.05,18*k))
 for(const j of [-1,1])routes.push(V(k*10,12.15,j*4),V(k*19,6.5,j*26),V(k*28,3.4,j*15),V(k*13,0,j*12),V(k*4.7,1.65,j*17))
}
const nave=routes.map(p=>p.multiply(V(width,scaleY,width)))
export function controller(level,style,{wall,cast,near,motion,fire,log,arena,warmup=false,difficulty}){
 const routes=arena?.routes?.map(p=>V(...p))||nave
 const nearest=q=>routes.reduce((a,b)=>q.distanceToSquared(a)<q.distanceToSquared(b)?a:b)
 let [name,delay,spring,turn,spread,predict,skill,learn]=levels[level]
 function tune(){
 if(!difficulty)return
 const value=difficulty.rating,i=Math.min(2,Math.floor(value))
 const a=levels[i],b=levels[i+1]
 const mix=k=>a[k]+(b[k]-a[k])*(value-i)
 name='Adaptive'
 delay=mix(1);spring=mix(2);turn=mix(3);spread=mix(4)
 predict=mix(5);skill=mix(6);learn=mix(7)
 }
 tune()
 const [persona,baseRange,aggro,air,cover,patience,trick]=styles[style]
 const range=baseRange+12
 const habits={dodge:0,high:0,jump:0,rush:0,trigger:0,spacing:26,spawnBoost:0}
 const heat=new Map(),avoid=new Map()
 let mood=0,streak=0,life=0,spawnAt=0,wrong=0
 const learnFrom=(key,value)=>habits[key]+=(value-habits[key])*learn
 let obs=[],heard=[],last,noise,seen,nextSense,nextPlan,nextMove,task,until,side,goal,commit,draw,hold,peek,coverSpot,route,routeUntil,stuck,lastPos,lastCheck,ready,post,contact,tracked,airborne,flourish
 const view=V(),rate=V(),drift=V(),wish=V(),pred=V(),temp=V()
 // Carry the rival's observed flight style across lives. Use only delayed
 // sightings and audible boosts, never the other player's live position.
 let flightBias=0,flightHeight=9,lastLift=-100,observed=-100,diveUntil=0,nextDive=0
 const heading=V()
 let nextDrift=0,coastUntil=0,evadeUntil=0,nextDodge=0,apexReady=true
 const lift=V(),ceiling=V(0,1,0)
 let jump=false,launch=null,nextBoost=0,landing=null,flight=0,airChain=false,hesitate=0,scan=0,peekHigh=false,escape=0,flank=null,flankEnd=0,peekAgain=false
 function spawn(a,t){
 nextDrift=coastUntil=evadeUntil=nextDodge=0;apexReady=true;heading.setScalar(0)
 diveUntil=0;nextDive=t+5+air*4
 flank=null;flankEnd=escape=0;scan=t;nextBoost=life=t;landing=null;airChain=false;hesitate=0;obs=[];heard=[];last=noise=commit=post=route=coverSpot=null
 seen=false;nextSense=nextPlan=nextMove=ready=until=routeUntil=hold=peek=draw=0
 side=sign();task='search';stuck=0;lastPos=a.p.clone();lastCheck=t
 contact=tracked=-100;airborne=false;flourish=0
 goal=V(0,1,0);view.copy(goal).sub(a.p).normalize();a.forward.copy(view);rate.set(0,0,0)
 drift.set(0,0,0);wish.set(0,0,0);jump=false;launch=null
 a.lock=0;a.target=null;a.cd=0;a.aiPose={pitch:0,lean:0,land:0,flip:0,raise:0}
 }
 function playerSpawn(t){
 learnFrom('spawnBoost',0);spawnAt=scan=t;last=noise=post=commit=null;seen=false;obs=[];heard=[];contact=-100;until=ready=0;task='search';route=null
 }
 function result(won,a,t,againstPlayer=true){
 if(difficulty){if(againstPlayer)difficulty.record(!won);tune()}
 streak=won?Math.max(1,streak+1):Math.min(-1,streak-1)
 mood=clamp(mood*.55+(won?.52:-.52),-1,1)
 if(!won){
 const spot=nearest(a.p);avoid.set(spot,t+9)
 wrong=streak<=-2?1:0
 }else{
 if(!a.ground||streak>1)flourish=t+.76
 until=0;route=null;seen=false;last=null;obs=[];heard=[];commit=null
 }
 }
 function hear(kind,p,a,t){
 if(a.dead)return
 const distance=a.p.distanceTo(p),radius={shot:72,boost:50,land:19,spawn:70}[kind]
 if(distance>radius)return
 const fuzz=(.8+distance*.14)*(1.25-skill*.48)
 const q=p.clone().add(V(rand(-fuzz,fuzz),rand(-.4,.4),rand(-fuzz,fuzz)))
 if(kind==='spawn'){
 // Only a quadrant, like the direction indicator the player gets.
 q.set(Math.round(q.x/16)*16,0,Math.round(q.z/16)*16)
 }
 heard.push({kind,p:q,t,at:t+delay+distance/340})
 }
 function perceive(a,b,t,eye){
 if(t>=nextSense){
 nextSense=t+1/30-.001
 const p=b.p.clone();p.y+=.96*player
 const d=p.clone().sub(eye),r=d.length();d.normalize()
 const focus=d.dot(view)
 const visible=!b.dead&&r<58&&focus>-.14&&!cast(eye,d,r-.24,true)
 const due=t+delay+(focus<.48?.095:0)
 obs.push({at:Math.max(due,obs.at(-1)?.at||0),t,visible,p,ground:b.ground,safe:b.safe>t})
 }
 while(heard.length&&heard[0].at<=t){
 const e=heard.shift()
 noise=e
 if(e.kind==='shot'){
 ready=e.t+.54;until=0;nextPlan=0
 if(seen&&last){
 post={p:last.p.clone(),t:e.t,right:V(-view.z,0,view.x).normalize(),dist:last.p.distanceTo(eye)}
 learnFrom('trigger',Number(e.t-contact<.45))
 }
 }
 if(e.kind==='boost'){
 if(e.t-lastLift<2.1)flightBias+=.42*(1-flightBias)
 lastLift=e.t
 }
 if(e.kind==='boost'&&e.t-spawnAt<2.3)learnFrom('spawnBoost',1)
 if(!seen)route=null
 }
 while(obs.length&&obs[0].at<=t){
 const s=obs.shift()
 if(!s.visible){seen=false;continue}
 const fresh=!last||s.t-last.t>.18
 const elapsed=Math.min(.1,s.t-observed)
 observed=s.t
 const flying=!s.ground&&s.p.y>4
 flightBias+=(Number(flying)-flightBias)*elapsed*(flying?1.45:.68)
 if(flying)flightHeight+=(s.p.y-.96*player-flightHeight)*elapsed*1.9
 s.v=fresh?V():s.p.clone().sub(last.p).multiplyScalar(1/(s.t-last.t)).clampLength(0,35)
 if(!fresh)s.v.lerp(last.v,.16)
 if(fresh){
 contact=s.t;draw=t;nextPlan=0;route=null;flank=null
 if(task!=='peek'&&task!=='bait')until=0
 }
 if(!s.ground&&!airborne&&last&&s.t-last.t<.12)learnFrom('jump',1)
 airborne=!s.ground
 if(s.t-tracked>.42){
 tracked=s.t;learnFrom('high',Number(s.p.y>5));learnFrom('spacing',s.p.distanceTo(eye))
 if(s.ground)learnFrom('jump',0)
 const spot=nearest(s.p)
 heat.set(spot,Math.min(6,(heat.get(spot)||0)*.75+learn*4))
 }
 if(post&&s.t-post.t>.26){
 if(s.t-post.t<.55){
 learnFrom('dodge',clamp(s.p.clone().sub(post.p).dot(post.right)/3,-1,1))
 learnFrom('rush',Number(s.p.distanceTo(eye)<post.dist-1.4))
 }
 post=null
 }
 seen=true;last=s;noise=null;scan=t
 }
 }
 function patrol(a,t){
 let best=-Infinity
 for(const p of routes){
 const r=p.distanceTo(a.p)
 if(r<5||p===route||p.y>a.p.y+14)continue
 const high=p.y>5
 const score=rand(0,6)-Math.abs(16-r)*.23+(heat.get(p)||0)+(high?air*5-3+habits.high:0)
 + (p.y>11&&style===3?3:0)-(avoid.get(p)>t?7:0)-(p.y>15&&skill<.5?8:0)-Math.min(1,(t-scan)/4)*.24*Math.hypot(p.x,p.z)
 if(score>best){best=score;goal.copy(p)}
 }
 route=nearest(goal);routeUntil=t+rand(1.05,2.05)
 }
 // Score reachable lateral lanes. Store a covered point for the return half of a peek.
 function findCover(eye,to){
 let best=-Infinity,spot=null
 const n=to.clone().sub(eye);n.y=0;n.normalize()
 for(const k of [-1,1])for(const a of [.85,1.5,2.2]){
 const v=n.clone().applyAxisAngle(up,k*a)
 const space=Math.min(7,wall(eye,v)-.65)
 if(space<1.6)continue
 for(const scale of [.52,1]){
 const q=eye.clone().addScaledVector(v,space*scale),d=to.clone().sub(q)
 const len=d.length()
 if(wall(q,d.normalize())>=len-.25)continue
 const score=-space*scale+(k===side?1:0)
 if(score>best){best=score;spot=q}
 }
 }
 return spot
 }
 function decide(a,t,eye,r){
 const vulnerable=ready>t,loading=a.cd>.11
 const bold=aggro+.21*mood+(wrong&&Math.random()<.42?.29:0)
 const high=style===3&&a.p.y<5&&t>=nextBoost
 const blocked=!!coverSpot
 const pick=[
 ['rush',r>range+2&&!loading?bold*.72+(vulnerable?1.7:0)+(r>range+6?.55:0):0],
 ['break',loading?1.43+cover:0],
 ['bait',!loading&&!vulnerable&&r>6?trick+.5+habits.trigger*.57:0],
 ['perch',high?1.35:0],
 ['peek',blocked&&!vulnerable?cover*1.45+.42+habits.rush*.4:0],
 ['vault',a.boost<=0&&t>=nextBoost?air*(1.1+skill)+(vulnerable?.42:0):0],
 ['duel',.76+patience*.54],
 ['reverse',r<8?.65+trick:0]
 ]
 let best=-Infinity
 for(const [key,w] of pick)if(w>0){
 const score=w+rand(0,.7)-(key===task?.38:0)
 if(score>best){best=score;task=key}
 }
 until=t+rand(.54,1.05)
 if(task==='rush')until=Math.min(t+.32,Math.max(t+.15,ready))
 if(task==='break')until=t+Math.max(.2,a.cd-.06)
 if(task==='bait'||task==='peek'){
 peek=t+rand(.13,.27);until=peek+rand(.26,.44)
 peekHigh=Math.random()<trick*.65;peekAgain=!peekHigh&&Math.random()<trick*.75
 }
 if(task==='reverse')side*=-1
 if(task==='rush'&&Math.random()<trick*.22)hesitate=t+rand(.09,.17)
 log('plan',task)
 }
 // Solve the high ballistic arc using the shared launch speed. The same surface
 // check and collision solver used by the player have final say.
 function arc(a,eye,dest){
 const dir=dest.clone().sub(a.p),h=dir.y;dir.y=0
 const r=dir.length(),disc=launchSpeed**4-gravity*(gravity*r*r+2*launchSpeed**2*h)
 if(disc<0||r<.1)return null
 const tangent=(launchSpeed**2+Math.sqrt(disc))/(gravity*r)
 dir.normalize();dir.y=tangent;dir.normalize()
 for(let j=1;j<=5;j++){
 const dt=j*.095,q=eye.clone().addScaledVector(dir,launchSpeed*dt)
 q.y-=.5*gravity*dt*dt
 const ray=q.sub(eye),len=ray.length()
 if(wall(eye,ray.normalize())<len-.15)return null
 }
 dir.negate()
 return near(eye,dir)?dir:null
 }
 function plan(a,t,eye){
 // Settle onto the current line just before the weapon is ready.
 if(seen&&a.cd>0&&a.cd<.14&&t>=coastUntil&&!landing&&wish.lengthSq()>.5){
 heading.copy(wish)
 coastUntil=t+a.cd+.09
 }
 // Finish the chosen firing line. A wall always overrides a held course.
 if((commit||t<coastUntil)&&!stuck&&heading.lengthSq()&&wall(eye,heading)>2.9){
 wish.copy(heading);return
 }
 const r=last?last.p.distanceTo(eye):100
 const fresh=last&&t-last.t<1.75
 if(t-lastCheck>.34){
 stuck=lastPos.distanceTo(a.p)<.75&&wish.lengthSq()>.1?stuck+1:0
 lastPos.copy(a.p);lastCheck=t
 if(stuck){side*=-1;route=null;escape=t+.31}
 }
 if(t>=nextMove&&t>=evadeUntil){
 side=Math.random()<.69?-side:side
 nextMove=t+rand(1.22,2.12)*(1.1-skill*.18)
 hold=t+(Math.random()<.09+trick*.08?rand(.09,.18):0)
 }
 // Longer strafe commitments must not freeze aim error for the entire arc.
 if(t>=nextDrift){
 nextDrift=t+rand(.76,1.68)*(1.1-skill*.18)
 drift.set(rand(-1,1),rand(-.82,.82),rand(-1,1))
 }
 // Keep an arc through short losses of sight, using only the delayed observation.
 const orbit=last&&t-last.t<.78
 const radial=orbit?last.p.clone().addScaledVector(last.v,Math.min(.33,t-last.t)).sub(a.p):null
 if(radial)radial.y=0
 const radius=radial?.length()??Infinity
 if(radial)radial.normalize()
 const attack=seen&&r<50
 if(attack&&(t>=until||["listen","intercept","ambush","search"].includes(task))){
 coverSpot=findCover(eye,last.p)
 decide(a,t,eye,r)
 }
 if(!attack&&!(t<until&&['break','peek','bait'].includes(task))){
 if(noise&&t-noise.t<(noise.kind==='spawn'?3.1:2.1)&&(!fresh||noise.t>last.t)){
 task='listen';goal.copy(noise.p)
 }else if(fresh){
 task=t-last.t<.64&&habits.rush+cover>1.02?'ambush':'intercept'
 goal.copy(last.p).addScaledVector(last.v,Math.min(.68,t-last.t+.22))
 }else{
 task='search'
 if(!route||t>routeUntil||a.p.distanceTo(goal)<3)patrol(a,t)
 }
 }else if(last){
 goal.copy(last.p)
 if(task==='perch'){
 const high=routes.filter(p=>p.y>4)
 goal.copy(high.reduce((a,b)=>a.distanceToSquared(eye)<b.distanceToSquared(eye)?a:b))
 }
 if(peekAgain&&task==='peek'&&t>peek+.16&&t<until){
 peek=t+.15;until=peek+.3;peekAgain=false
 }
 if(coverSpot&&(task==='break'||(task==='peek'||task==='bait')&&t<peek))goal.copy(coverSpot)
 }
 // Approach from an oblique angle if the last sighting is behind cover.
 if(task==='intercept'&&!seen&&r>5){
 if(!flank||t>flankEnd){
 const axis=goal.clone().sub(a.p);axis.y=0;axis.normalize()
 let score=-Infinity
 for(const turn of [-1.26,-.68,.68,1.26]){
 const v=axis.clone().applyAxisAngle(up,turn)
 const space=Math.min(wall(eye,v)-.7,12)
 if(space<2)continue
 const q=eye.clone().addScaledVector(v,space),ray=goal.clone().sub(q),len=ray.length()
 const value=(wall(q,ray.normalize())>len-.2?8:0)+space-Math.abs(len-range)*.52
 if(value>score){score=value;flank=q}
 }
 flankEnd=t+.48
 }
 if(flank&&flank.distanceTo(eye)>1.8)goal.copy(flank)
 }
 const delta=goal.clone().sub(a.p),rise=delta.y;delta.y=0
 const dist=delta.length();delta.normalize()
 const strafe=V(-delta.z,0,delta.x)
 wish.copy(delta)
 if(task==='ambush')wish.setScalar(0)
 else if(attack&&task!=='perch'&&!(coverSpot&&goal.equals(coverSpot))){
 // A clear long angle is worth keeping until the rival breaks sight.
 const lane=radius>31&&radius<46&&task!=='rush'&&ready<t
 const target=(lane?Math.min(39,radius+4.2):range)+(task==='break'?2:task==='rush'&&ready>t?-2:0)
 const closing=a.v.dot(radial)
 let forward=clamp((radius-target)*.19-.038*closing+.14,-1.55,1.1)
 if(task==='reverse')forward=-1.2
 if(t<evadeUntil&&radius<range)forward=Math.min(forward,-.48)
 if(task==='bait'&&t<peek)forward-=.35
 wish.copy(radial).multiplyScalar(forward).addScaledVector(strafe.set(-radial.z,0,radial.x),side)
 // Reverse before pinning against stone, rather than cutting across the opponent.
 if(wall(eye,wish.normalize())<3.6){
 const alt=radial.clone().multiplyScalar(forward).addScaledVector(strafe,-side).normalize()
 if(wall(eye,alt)>4.6){wish.copy(alt);side*=-1;nextMove=t+.8}
 }
 if(hold>t&&task==='duel')wish.setScalar(0)
 }
 if(orbit&&radius<range+1.5&&!attack&&task==='intercept'){
 wish.set(-radial.z,0,radial.x).multiplyScalar(side).addScaledVector(radial,(radius-range)*.3)
 }
 if(style===3&&attack&&a.p.y>4&&task==='duel'&&a.ground)wish.setScalar(0)
 if(t<hesitate||coverSpot&&goal.equals(coverSpot)&&dist<.8)wish.setScalar(0)
 wish.normalize()
 let obstruction=wish.lengthSq()?wall(eye,wish):100
 if(obstruction<2.7||t<escape){
 let best=-Infinity,chosen=wish.clone()
 for(const angle of [.55,-.55,1.1,-1.1,1.58,-1.58,2.3,-2.3]){
 const option=wish.clone().applyAxisAngle(up,angle*side)
 const score=Math.min(8,wall(eye,option))+.9*option.dot(delta)-Math.abs(angle)*1.1-(radius<range?Math.max(0,option.dot(radial))*6:0)
 if(score>best){best=score;chosen.copy(option)}
 }
 wish.copy(chosen)
 }
 jump=a.ground&&(obstruction<1.55||stuck>0||Math.random()<(.003+air*air*skill*.04))
 if(a.ground){airChain=false;landing=null}
 if(landing&&t<flight&&!a.ground){
 const steer=landing.clone().sub(a.p);steer.y=0
 if(steer.length()<1.5)wish.setScalar(0)
 else wish.copy(steer.normalize())
 }else landing=null
 // Break out tangentially if either duelist closes too fast.
 if(radius<range*.68){
 landing=null
 const peel=clamp((range*.74-radius)*.35,.28,2.3)
 wish.set(-radial.z,0,radial.x).multiplyScalar(side).addScaledVector(radial,-peel).normalize()
 if(wall(eye,wish)<2.5){
 const other=V(radial.z,0,-radial.x).multiplyScalar(side).addScaledVector(radial,-peel*.42).normalize()
 if(wall(eye,other)>wall(eye,wish)){wish.copy(other);side*=-1;nextMove=t+.75}
 }
 }
 // Occasionally carry a jump past the ideal turn instead of correcting it.
 if(a.ground||a.v.y>5)apexReady=true
 if(apexReady&&!a.ground&&Math.abs(a.v.y)<3&&!landing&&t>=evadeUntil){
 apexReady=false
 heading.set(a.v.x,0,a.v.z)
 if(heading.lengthSq()>36&&Math.random()<.48-.2*skill){
 heading.normalize()
 if(wall(eye,heading)>5){
 coastUntil=t+rand(.18,.34);wish.copy(heading);return
 }
 }
 }
 // Reboost on the descending arc. Match the rival's altitude band while
 // keeping the lateral orbit, with occasional landings to use cover.
 const chase=flightBias>.42&&(fresh||t-lastLift<2.5||t-life<2)
 if(chase){
 if(t>nextDive&&!a.ground&&a.v.y<0){
 diveUntil=t+rand(.83,1.32)
 nextDive=diveUntil+rand(4,7)+air*3
 }
 if(t<diveUntil&&!stuck)return
 const height=clamp(flightHeight+(radius<range*.8?6:.45)+air*2+1.65*Math.sin((t-life)*1.86),6,22)
 if(!commit&&a.boost<=0&&t>life+.28&&
    (a.ground||a.v.y< -3&&a.p.y<height-1)&&a.p.y<height+1&&
    !(coverSpot&&goal.equals(coverSpot)&&t<peek)){
 const room=wall(eye,ceiling)-.52
 if(room>3.6){
 const rise=Math.min(room,clamp(height+3.2-a.p.y,4,16))
 const vertical=Math.sqrt(2*gravity*rise)/launchSpeed
 lift.copy(wish)
 if(lift.lengthSq()<.01)lift.set(-view.z,0,view.x)
 lift.setLength(-Math.sqrt(1-vertical*vertical));lift.y=-vertical
 if(near(eye,lift)){
 launch=lift;landing=null;jump=false
 nextBoost=t+boostCooldown
 log('botBoost','orbit')
 if(!a.ground){airChain=true;log('chain')}
 }
 }
 }
 return
 }
 const high=rise>2.8&&dist<25&&radius>19&&(!attack||task==='perch')
 if(a.boost<=0&&t>nextBoost&&(a.ground||!airChain&&a.v.y<3&&skill>.45&&a.p.y<15&&!landing)&&!commit&&t>life+.28){
 const vertical=radius<range*.75&&a.ground&&wall(eye,wish)>6||task==='vault'||high||stuck>=2||obstruction<2.4&&a.ground||(task==='peek'||task==='bait')&&t>=peek&&peekHigh
 const dodge=attack&&a.p.y<12&&(task==='break'||ready>t)&&Math.random()<skill*air*air*.33
 if(vertical||dodge){
 if(wall(eye,ceiling)<4.12)return
 const dest=high?goal:a.p.clone().addScaledVector(wish,orbit?rand(6,10):rand(7,16))
 launch=arc(a,eye,dest)
 if(launch&&high&&!dodge){landing=dest.clone();flight=t+1.93}
 if(a.p.y>12&&!high)launch=null
 // Push off a wall when escaping a corner, retaining a low attack line.
 if(!high&&a.ground&&wish.lengthSq()>.5){
 const back=wish.clone().negate()
 if(wall(eye,back)<3){
 back.y=-.36;back.normalize()
 if(near(eye,back))launch=back
 }
 }
 if(!launch||dodge){
 landing=null
 const probe=wish.clone().negate();probe.y=-rand(.35,1.1);probe.normalize()
 if(near(eye,probe))launch=probe
 }
 if(launch){
 jump=false;log('botBoost',task)
 nextBoost=t+rand(.71,1.13)+(1-air)**2*(6.1-2*skill)+(1-skill)*.37
 if(!a.ground){airChain=true;log('chain')}
 }
 }
 }
 }
 function aim(a,t,dt,eye){
 const visible=seen&&last
 // Compensate for our own strafe around the previous point of focus.
 // Only the bot's own displacement is available without sensory delay.
 if(last&&t-last.t<.85){
 const r=Math.max(2,eye.distanceTo(last.p))
 view.addScaledVector(a.v,-dt*Math.min(.99,.76+.31*skill,turn*r/Math.max(1,a.v.length()))/r).normalize()
 }
 const arc=warmup&&seen&&last&&!last.ground
 const tracking=last&&t-last.t<.85
 if(tracking){
 // Use only perceived target motion. Keep ground duels and other profiles unchanged.
 const aerial=level===1&&style===0&&(
   (!a.ground&&a.v.lengthSq()>9)||(!last.ground&&last.v.lengthSq()>9))
 const lag=t-last.t
 const lead=arc ? lag+.113 : Math.min(.56,lag+1.55/spring+.067)*(predict+(aerial&&last.ground ? .07 : 0))
 pred.copy(last.p).addScaledVector(last.v,lead)
 if(!last.ground)pred.y-=.5*gravity*lead*lead
 // A finite difference measures velocity slightly before the sample.
 // Forecast gravity from there, allowing for the turn and trigger delay.
 if(arc)pred.y=Math.max(.96*player,pred.y-.74*(gravity/32)*lead)
 const r=eye.distanceTo(last.p)
 if(aerial&&!a.ground&&!last.ground)pred.y+=.4*Math.max(0,.9-pred.y)
 const lateral=last.v.x**2+last.v.z**2
 const noiseScale=arc ? .54+.42*clamp(1-lateral/9,0,1) : aerial ? (a.ground ? .88 : .94) : 1
 const error=spread*noiseScale*(.42+r*.026+last.v.length()*.031)*(1+Math.abs(mood)*.09)
 pred.addScaledVector(drift,error)
 if(ready>t-.16)pred.addScaledVector(temp.set(-view.z,0,view.x),habits.dodge*.82)
 pred.y+=habits.jump*.16+habits.spawnBoost*.1
 }else{
 pred.copy(goal);pred.y+=.95
 if(noise&&t-noise.t<1.1)pred.copy(noise.p)
 else if(t-scan>1.1){
 // Sweep both flanks while searching. Never turn toward an unobserved player.
 pred.sub(eye).applyAxisAngle(up,Math.sin((t-scan)*2.25)*1.48).add(eye)
 }
 if(pred.distanceToSquared(eye)<3)pred.copy(eye).addScaledVector(wish,4)
 }
 if(commit)pred.copy(commit.point)
 const desired=pred.clone().sub(eye).normalize()
 const error=view.angleTo(desired)
 // Turn along the tangent to the viewing sphere, with acceleration and inertia.
 const tangent=temp.copy(desired).addScaledVector(view,-view.dot(desired))
 if(tangent.lengthSq()<1e-8&&error>1)tangent.set(view.z,0,-view.x)
 const flick=visible&&t-draw<.24&&error>.065
 const k=(arc ? 20 : spring)*(flick?1.38:1)
 rate.addScaledVector(tangent.normalize(),Math.min(1,error)*k*k*dt)
 rate.multiplyScalar(Math.exp(-k*1.54*dt)).clampLength(0,turn*(flick?1.3:1))
 view.addScaledVector(rate,dt).normalize();rate.addScaledVector(view,-view.dot(rate))
 a.forward.set(view.x,0,view.z).normalize()
 if(commit){
 a.lock=Math.max(.001,commit.at-t)
 if(t>=commit.at){
 // The chosen point is fixed. A last-second dodge can beat it.
 const d=view.clone();commit=null;a.lock=0;until=0;nextPlan=0
 log('botFire',task,eye.distanceTo(pred));fire(a,eye,d)
 // Use the reload to break away. Occasionally stay exposed a beat too long.
 if(t>=nextDodge&&Math.random()<.7+.15*skill){
 task='break';until=evadeUntil=t+.37;coastUntil=0
 nextDodge=t+1.25;nextMove=Math.max(nextMove,t+1.12)
 if(Math.random()<.38)side*=-1
 }else if(t>=nextDodge)coastUntil=t+.19
 }
 return
 }
 a.lock=0
 if(!visible||last.safe||last.p.distanceTo(eye)>48||a.cd>0||launch)return
 const wait=t-draw
 const limit=(arc ? 1.5 : 1)*(.23+spread*.6+Math.min(.54,Math.max(0,wait-.2)*.65))*(1.18-patience*.32)/Math.max(3,eye.distanceTo(pred))
 const snap=flick&&skill>.45&&error<limit*1.85&&style===5
 if(wait>.055+patience*.065-Math.abs(mood)*.022&&(snap||error<limit&&(!flick||skill>.5))){
 const duration=.052+patience*.042
 heading.copy(wish)
 if(!heading.lengthSq())heading.set(a.v.x,0,a.v.z).normalize()
 commit={point:eye.clone().addScaledVector(view,pred.distanceTo(eye)),at:t+duration};a.lock=duration
 log('aim',task)
 }
 }
 function tick(a,b,t,dt){
 const eye=a.p.clone();eye.y+=1.255*player-a.step
 perceive(a,b,t,eye)
 if(t>=nextPlan){nextPlan=t+1/14;plan(a,t,eye)}
 a.target=seen?b:null
 aim(a,t,dt,eye)
 motion(a,wish,jump,launch,dt)
 jump=false;launch=null
 const pose=a.aiPose
 pose.pitch=Math.asin(clamp(view.y,-1,1))
 pose.land=a.landed?1:pose.land*Math.exp(-dt*11)
 pose.lean+=((a.v.x*view.z-a.v.z*view.x)*.009-pose.lean)*(1-Math.exp(-dt*10))
 pose.raise+=((seen&&!last.safe&&a.cd<.19?1:0)-pose.raise)*(1-Math.exp(-dt*16))
 pose.flip=clamp((flourish-t)/.76,0,1)
 }
 return {spawn,playerSpawn,hear,result,tick,persona,name,style,
 info:()=>({rating:difficulty?.rating,name,persona,task,seen,mood,streak,habits:{...habits},ready,range,life,learning:learn})}
}
