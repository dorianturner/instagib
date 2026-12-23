// Final kill replay. A small ring of recent poses, plus a slow-motion camera
// path that rides the bolt. Shots are instant in play, so the flight is staged.
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const stride=10
export function recorder(slots=170,seats=6){
 const size=stride*seats
 const ring=Array.from({length:slots},()=>({t:0,data:new Float32Array(size)}))
 let count=0,last=-1
 return {
 clear(){count=0;last=-1},
 record(t,actors){
 if(count&&t-last<1/95)return
 last=t
 const s=ring[count++%slots];s.t=t
 actors.forEach((a,i)=>{
 const j=i*stride,d=s.data
 d[j]=a.p.x;d[j+1]=a.p.y;d[j+2]=a.p.z
 d[j+3]=a.v.x;d[j+4]=a.v.y;d[j+5]=a.v.z
 d[j+6]=a.forward.x;d[j+7]=a.forward.z
 d[j+8]=a.ground?1:0;d[j+9]=a.dead?1:0
 })
 },
 // Copy the last stretch, since play continues after most kills.
 copy(from){
 const out=[]
 for(let i=Math.max(0,count-slots);i<count;i++){
 const s=ring[i%slots]
 if(s.t>=from)out.push({t:s.t,data:s.data.slice()})
 }
 return out
 }
 }
}
export function poseAt(frames,seat,t,out={}){
 let i=frames.length-1
 while(i>0&&frames[i-1].t>=t)i--
 const b=frames[i],a=frames[Math.max(0,i-1)],j=seat*stride
 const x=a.data,y=b.data
 let u=b.t>a.t?clamp((t-a.t)/(b.t-a.t),0,1):1
 // Never slide across a respawn.
 if((x[j]-y[j])**2+(x[j+1]-y[j+1])**2+(x[j+2]-y[j+2])**2>9)u=1
 const at=k=>x[j+k]+(y[j+k]-x[j+k])*u
 out.p=[at(0),at(1),at(2)];out.v=[at(3),at(4),at(5)];out.forward=[at(6),at(7)]
 out.ground=y[j+8]===1;out.dead=(u<1?x:y)[j+9]===1
 return out
}
// The shooter saw a slightly older pose than the relay's confirmation time.
// Find the recent moment when the victim stood where the bolt landed.
export function closest(frames,seat,point,from){
 let time=frames.at(-1).t,best=Infinity
 const j=seat*stride
 for(const {t,data} of frames)if(t>=from&&!data[j+9]){
 const d=(data[j]-point.x)**2+(data[j+2]-point.z)**2+Math.max(0,Math.abs(data[j+1]+.9-point.y)-.9)**2
 if(d<=best){best=d;time=t}
 }
 return time
}
export const draw=.4,settle=1.3
export function timeline(length){
 const flight=clamp(.9+length*.016,1,1.7)
 return {flight,impact:draw+flight,total:draw+flight+settle}
}
// Distances run along the shot. time is relative to the hit.
export function shotAt(t,length,line=timeline(length)){
 const start=Math.min(1,length)
 if(t<draw)return {phase:0,time:-.5+.15*t/draw,bolt:start,eye:0,u:t/draw}
 if(t<line.impact){
 const u=(t-draw)/line.flight,e=.35*u+.65*u*u*(3-2*u)
 const bolt=start+(length-start)*e
 return {phase:1,time:-.35*(1-u),bolt,eye:Math.max(0,bolt-1.6),u}
 }
 const u=clamp((t-line.impact)/settle,0,1)
 return {phase:2,time:0,bolt:length,eye:Math.max(0,length-1.6-3.4*(1-(1-u)**3)),u}
}
