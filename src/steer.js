// Steering is shared by both duelists and bots. Commit to a hard reversal
// through zero velocity so spamming the opposite key cannot skip the brake.
export function steer(a,wish,dt){
 const v=a.v,speed=Math.hypot(v.x,v.z),moving=wish.x*wish.x+wish.z*wish.z>.01
 const limit=Math.max(15.5,speed-dt*(a.ground?28:6))
 let acc=185
 if(a.ground||!moving)a.turn=0
 if(!a.ground){
 const dot=speed>.01?(v.x*wish.x+v.z*wish.z)/speed:0
 if(speed>5&&dot<-.72){
 a.turn=Math.min(.42,(speed+limit)/105);a.tx=wish.x;a.tz=wish.z
 }else if(a.turn&&a.tx*wish.x+a.tz*wish.z<.8)a.turn=0
 acc=!moving?62:a.turn>0?105:speed<1?145:145+35*(1-Math.abs(dot))
 if(a.turn>0)a.turn=Math.max(0,a.turn-dt)
 // Allow small corrections from the moment of launch.
 if(a.impulse>0)acc*=.08+.92*(1-a.impulse/.115)**2
 }
 a.impulse=Math.max(0,(a.impulse||0)-dt)
 const dx=wish.x*limit-v.x,dz=wish.z*limit-v.z
 const k=Math.min(1,acc*dt/(Math.hypot(dx,dz)||1))
 v.x+=dx*k;v.z+=dz*k
}
