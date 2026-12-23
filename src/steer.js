import {runSpeed} from './arenas.js'
// A momentum hop needs a fresh press close to touchdown. Holding or mashing
// the key still jumps, but never earns the speed.
export const hopWindow={early:.07,late:.06},hopGain=2.4,hopLimit=runSpeed*1.2
export function pressJump(a){a.tap=a.press<.25?9:0;a.press=0}
export function cadence(a,dt){
 a.tap=(a.tap??9)+dt;a.press=(a.press??9)+dt
 if(!a.ground){a.airtime=(a.airtime||0)+dt;return}
 // Ignore steps and seams that lift the feet for a few frames.
 if(a.airtime>0){a.contact=a.airtime>.2?0:9;a.airtime=0}
 else a.contact=(a.contact??9)+dt
 if(a.contact>hopWindow.late)a.flow=false
}
export function hop(a){
 const speed=Math.hypot(a.v.x,a.v.z)
 if(!(a.contact<=hopWindow.late&&a.tap<=hopWindow.early)||speed<8)return false
 // Launch speed above the limit is kept, never increased.
 const k=Math.max(speed,Math.min(hopLimit,speed+hopGain))/speed
 a.v.x*=k;a.v.z*=k;a.flow=true;a.tap=9
 return true
}
// Apply a braking budget through zero. A short gap between opposite taps
// shouldn't turn a reversal into a fresh start at full acceleration.
export function steer(a,wish,dt){
 const v=a.v,speed=Math.hypot(v.x,v.z),moving=wish.x*wish.x+wish.z*wish.z>.01
 const limit=Math.max(runSpeed,speed-dt*(a.ground?28:a.flow?2:6))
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
