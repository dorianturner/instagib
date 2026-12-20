import {runSpeed} from './arenas.js'
// Apply a braking budget through zero. A short gap between opposite taps
// shouldn't turn a reversal into a fresh start at full acceleration.
export function steer(a,wish,dt){
 const v=a.v,speed=Math.hypot(v.x,v.z),moving=wish.x*wish.x+wish.z*wish.z>.01
 const limit=Math.max(runSpeed,speed-dt*(a.ground?28:6))
 const dot=speed>.01?(v.x*wish.x+v.z*wish.z)/speed:0
 const reverse=2*runSpeed/(a.ground?.29:.47)
 if(moving&&speed>.65&&dot<-.62){
 a.turn=Math.min(.62,(speed+limit)/reverse);a.tx=wish.x;a.tz=wish.z
 }else if(moving&&a.turn&&a.tx*wish.x+a.tz*wish.z<.72)a.turn=0
 let acc
 if(!moving)acc=a.ground?156:55
 else if(a.turn>0)acc=reverse
 else acc=a.ground?178:136+20*(1-Math.abs(dot))
 if(a.turn>0)a.turn=Math.max(0,a.turn-dt)
 // Keep small corrections available during a launch.
 if(!a.ground&&a.impulse>0)acc*=.08+.92*(1-a.impulse/.115)**2
 a.impulse=Math.max(0,(a.impulse||0)-dt)
 const dx=wish.x*limit-v.x,dz=wish.z*limit-v.z
 const k=Math.min(1,acc*dt/(Math.hypot(dx,dz)||1))
 v.x+=dx*k;v.z+=dz*k
}
