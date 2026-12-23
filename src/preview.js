// Looping Armoury previews. They reuse the live crossbow, beams and blast, and
// borrow a corner of the main canvas while the menu covers it, so there is no
// second WebGL context and no video to download.
import * as T from 'three'
import {V,pi,gl,scene as arena,mesh,glow} from './world'
import {outline,trace,fadeBeams,explode,animate,blast,hand,eye} from './actors'
const stage=new T.Scene(),view=new T.PerspectiveCamera(42,16/9,.05,60)
stage.background=new T.Color(0x0b080d)
stage.add(new T.HemisphereLight(0xffe2c0,0x3a2440,1.25))
const lamp=new T.DirectionalLight(0xffc695,2.4);lamp.position.set(-3,5,4);stage.add(lamp)
const wall=mesh(stage,new T.PlaneGeometry(60,30),0x17131c,0,8,-9)
const ground=mesh(stage,new T.PlaneGeometry(60,40),0x1c161b);ground.rotation.x=-pi/2
const halo=glow(stage,0x4a2018,0,2.2,-8.8,15)
const beams=[],muzzle=V(-3.4,.75,.8),target=V(3.6,2.3,-6)
const spark=glow(stage,0xffffff,target.x,target.y,target.z,1.6)
const lengths={trail:1.8,finish:2.6,death:2.9}
export function previewer(canvas,bow,model){
 const out=canvas.getContext('2d'),size=new T.Vector2()
 let kind,item,t=0,fired=false,frame=0,last=0,active=()=>false,done
 function trail(dt){
 view.position.set(0,1.7,5.4);view.lookAt(.2,1.55,-2);halo.visible=false
 if(!fired&&t>.3){fired=true;trace(muzzle,target,true,false,0,item.color,stage,beams);spark.material.color.setHex(item.color??0xff9e32)}
 // A beam lasts a fifth of a second in play. Slow it enough to read.
 fadeBeams(beams,dt*.22)
 spark.material.opacity=fired?Math.max(0,1-(t-.3)*1.05):0
 gl.render(stage,view)
 }
 function finish(){
 view.position.set(0,1.7,5.4);view.lookAt(0,1.6,-2);halo.visible=true
 gl.render(stage,view);gl.clearDepth()
 const shot=t-.35,toss=Math.min(1,Math.max(0,(t-1.15)/.78))
 bow.finish(item)
 bow.update(shot<0?0:.54-shot,shot<0?0:Math.max(0,1-shot*5.8),Math.sin(t*2.4)*.004,0,0,toss||1,1,0,t,false,false)
 const aspect=eye.aspect
 // Crop toward the lower half, where the bow sits in play.
 eye.aspect=16/9;eye.setViewOffset(1600,900,190,170,1300,731)
 gl.render(hand,eye)
 eye.aspect=aspect;eye.clearViewOffset()
 }
 function death(dt){
 view.position.set(0,1.75,6.2);view.lookAt(0,1.45,0);halo.visible=true
 const {g}=model()
 if(!fired&&t>.6){fired=true;explode(V(0,1.23,0),.35,V(0,.1,-.5),0,false,false,false,false,item)}
 if(fired)animate(dt*.6)
 g.position.set(0,0,0);g.rotation.y=.35;g.visible=!fired
 // pose() restores the spawn-protection outline before play resumes.
 outline(model(),false)
 blast.visible=blast.visible&&fired
 // Lend the shared objects to this scene for a single draw.
 const shown=g.parent
 stage.add(g,blast)
 gl.render(stage,view)
 shown.add(g);arena.add(blast)
 }
 const draw={trail,finish,death}
 function restart(){t=0;fired=false;spark.material.opacity=0;fadeBeams(beams,9)}
 function stop(){
 cancelAnimationFrame(frame);frame=0;item=null
 restart();blast.visible=false;done?.()
 }
 function step(now){
 if(!active()){stop();return}
 frame=requestAnimationFrame(step)
 const dt=Math.min(.05,(now-last)/1000);last=now
 t+=dt
 if(t>lengths[kind])restart()
 gl.getSize(size)
 const ratio=gl.getPixelRatio(),w=Math.floor(Math.min(canvas.width/ratio,size.x,size.y*16/9)),h=Math.floor(w*9/16)
 gl.setViewport(0,0,w,h);gl.setScissor(0,0,w,h);gl.setScissorTest(true);gl.clear()
 draw[kind](dt)
 gl.setScissorTest(false);gl.setViewport(0,0,size.x,size.y)
 // Copy before yielding; the drawing buffer is not preserved between frames.
 const source=gl.domElement,sw=Math.floor(w*ratio),sh=Math.floor(h*ratio)
 out.drawImage(source,0,source.height-sh,sw,sh,0,0,canvas.width,canvas.height)
 }
 return {
 show(nextKind,next,visible,onStop){
 if(item===next)return
 // Finish previews dress the real crossbow. Undress it before moving on.
 done?.()
 kind=nextKind;item=next;active=visible;done=onStop
 blast.visible=false;restart()
 if(!frame){last=performance.now();frame=requestAnimationFrame(step)}
 },
 state:()=>({kind,name:item?.name,t,playing:!!frame})
 }
}
