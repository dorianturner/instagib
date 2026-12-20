import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {V,pi,TAU,sin,cos,clamp,scene,cam,gl,group,mesh,mat,ring,ball,tube,glow,texture,blocks,arenaId} from './world'
let arch
const cube=new T.BoxGeometry(),orange=0xffab48,black=0x1b1720,brass=0x996042
let seed=781
const rnd=()=> (seed=seed*16807%2147483647)/2147483647
export function box(g,c,x,y,z,w,h,d,lit=true){
 let m=mesh(g,cube,c,x,y,z,lit);m.scale.set(w,h,d);return m
}
export function batch(g,shadows=false){
 g.updateWorldMatrix(true,true)
 let inv=g.matrixWorld.clone().invert(),groups=new Map()
 g.traverse(m=>{
 if(!m.isMesh)return
 // Keep shared vertices for the static arena. Animated hit meshes stay triangle lists.
 let geo=!shadows&&m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
 if(shadows&&!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i))
 geo.applyMatrix4(inv.clone().multiply(m.matrixWorld))
 if(!groups.has(m.material))groups.set(m.material,[])
 groups.get(m.material).push(geo)
 })
 g.clear()
 for(let [c,list] of groups){
 let m=mesh(g,mergeGeometries(list),c)
 m.castShadow=m.receiveShadow=shadows&&!c.isMeshBasicMaterial
 }
}
function rock(light,flag=false){
 let map=texture(1024,(c,n)=>{
 c.fillStyle='#211d20';c.fillRect(0,0,n,n)
 if(flag){
 // Broken courses of slate with chipped edges, packed seams and branching cracks.
 const rows=[0,157,268,459,592,734,888,1024]
 for(let j=0;j<rows.length-1;j++){
 let y=rows[j],h=rows[j+1]-y,x=0
 while(x<n){
 let w=105+Math.floor(rnd()*193)
 if(n-x-w<94)w=n-x
 let col=light-8+rnd()*14,cut=3+rnd()*21
 c.beginPath();c.moveTo(x+cut,y+2)
 for(let [ax,ay,bx,by] of [[cut,2,w-8,2],[w-2,7,w-2,h-9],[w-8,h-2,8,h-2],[2,h-8,2,cut]]){
 c.lineTo(x+ax,y+ay)
 for(let l=1;l<=15;l++){
 let chip=rnd()<.12?9:2
 c.lineTo(x+ax+(bx-ax)*l/15+(rnd()-.5)*chip,y+ay+(by-ay)*l/15+(rnd()-.5)*chip)
 }
 }
 c.closePath();c.fillStyle='hsl('+(200+rnd()*80)+',8%,'+col+'%)';c.fill()
 c.save();c.clip()
 for(let i=0;i<80;i++){
 c.fillStyle=i%3?'#100e1a12':'#ffcdaa0c'
 c.beginPath();c.ellipse(x+w*rnd(),y+h*rnd(),rnd()*28,1+rnd()*12,-.37,0,TAU);c.fill()
 }
 c.strokeStyle='#18141f85';c.lineWidth=8;c.strokeRect(x,y,w,h)
 c.fillStyle='#ffe3bc4f';c.fillRect(x+cut,y+4,w-cut-10,2)
 if(rnd()<.44){
 c.beginPath();let u=x+rnd()*w
 c.moveTo(u,y)
 for(let i=1;i<18;i++){u+=rnd()*24-10;c.lineTo(u,y+i*h/17)}
 c.strokeStyle='#130f19a0';c.lineWidth=2.8;c.stroke()
 }
 c.restore()
 x+=w
 }
 }
 }
 let w=256,h=128
 if(!flag)for(let j=0;j<n;j+=h)for(let i=-w+(j/h%2)*w/2;i<n;i+=w){
 let b=light+rnd()*13
 c.fillStyle='hsl('+(220+rnd()*35)+',7%,'+b+'%)'
 c.beginPath();c.roundRect(i+2,j+2,w-4,h-4,4+rnd()*10);c.fill()
 c.fillStyle='#ffeddb4d';c.fillRect(i+9,j+3,w-18,3);c.fillRect(i+3,j+9,2,h-18)
 for(let a=0;a<13;a++){
 c.fillStyle=rnd()<.5?'#190e1030':'#f9cda408';c.beginPath();c.ellipse(i+rnd()*w,j+rnd()*h,2+rnd()*28,1+rnd()*8,rnd(),0,TAU);c.fill()
 }
 }
 let px=c.getImageData(0,0,n,n)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 let i=(y*n+x)*4,t=(rnd()-.5)*38+7*sin(.073*x+sin(y/19)*2)*cos(y/12)+6*sin((x+y)/50)+7*cos(x/16-y/39)
 for(let k=0;k<3;k++)px.data[i+k]+=t
 }
 c.putImageData(px,0,0)
 for(let i=0;i<1200;i++){
 let x=rnd()*n,y=rnd()*n
 c.fillStyle=i%3?'#180f1342':'#40382150'
 c.beginPath();c.ellipse(x,y,1+rnd()*5,2+rnd()*24,rnd()*.24,0,TAU);c.fill()
 }
 for(let i=0;i<80;i++){
 let x=rnd()*n,y=rnd()*n
 c.beginPath();c.moveTo(x,y)
 for(let j=0;j<7;j++){x+=rnd()*15-6;y+=rnd()*8;c.lineTo(x,y)}
 c.strokeStyle='#170f1a96';c.lineWidth=1.75;c.stroke()
 }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 return finish(map)
}
const clock={value:0},spark={value:new T.Vector4()},source={value:new T.Vector4()}
export const storm={value:0}
export function lightFrame(time){
 clock.value=time
 // A soft rise and longer decay, confined to the upper stone and haze.
 let u=time%56
 const light=d=>d<0?0:(1-Math.exp(-d*13))*Math.exp(-d*2.65)
 storm.value=1.85*(light(u-12)+light(u-37.6))
}
export function flareAt(p,power,muzzle=false){
 let u=muzzle?source:spark
 u.value.set(p.x,p.y,p.z,power)
}
export function fadeLights(dt){spark.value.w*=Math.exp(-10*dt);source.value.w*=Math.exp(-17*dt)}
// Bake a room-sized mask. Green holds wetness and red holds silt.
const muck=texture(1024,(c,n)=>{
 c.fillStyle='#070704';c.fillRect(0,0,n,n)
 let seed=32791,random=()=> (seed=seed*16807%2147483647)/2147483647
 for(let size of [9,20,44,92,177,441,1024]){
 let layer=document.createElement('canvas');layer.width=layer.height=size
 let ctx=layer.getContext('2d'),data=ctx.createImageData(size,size)
 for(let i=0;i<data.data.length;i+=4){
 data.data[i]=random()*255;data.data[i+1]=random()*255;data.data[i+2]=random()*255;data.data[i+3]=255
 }
 ctx.putImageData(data,0,0);c.globalAlpha=size<30?.74:size<200?.33:.19;c.drawImage(layer,0,0,n,n)
 }
 c.globalAlpha=.56
 for(let j=0;j<3000;j++){
 let x=random()*n,y=random()*n
 if(Math.abs(x-512)<120&&random()<.81)continue
 c.fillStyle=j%4?'#c15553':'#455739';c.beginPath()
 c.ellipse(x,y,.5+random()*1.5,.4+random()*4,random()*3,0,TAU);c.fill()
 }
})
muck.colorSpace=T.NoColorSpace
function finish(map){
 let m=new T.MeshLambertMaterial({map})
 m.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{arenaId,muck:{value:muck},storm,clock,spark,source,glassLight:{value:stained.map}})
 s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wp=position/vec3(1.4,1.6,1.4);')
 s.fragmentShader='uniform float arenaId;uniform sampler2D glassLight,muck;uniform vec4 spark,source;uniform float clock,storm;varying vec3 wp;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 p=abs(wp);
 vec3 l=p-vec3(10.,3.7,7.7),l2=p-vec3(4.4,2.,16.6);
 vec3 moon=p-vec3(0.,14.,30.);
 float bloom=12./(1.+dot(l,l))+6./(1.+dot(l2,l2));
 float ray=exp(-.035*(p.x-.24*p.z)*(p.x-.24*p.z));
 float window=120./(28.+dot(moon,moon));
 vec3 N=inverseTransformDirection(normal,viewMatrix);
 vec3 E=normalize(cameraPosition/vec3(1.4,1.6,1.4)-wp);
 vec3 L=normalize(vec3(-.48,.83,.35));
 float gloss=pow(max(0.,dot(reflect(-L,N),E)),28.);
 vec2 pane=(wp.xz-vec2(3.,sign(wp.z)*17.)+wp.y*vec2(.37,.56))/vec2(17.,25.);
 vec2 dPaneX=dFdx(pane),dPaneY=dFdy(pane);
 float mask=1.-smoothstep(.38,.5,length(pane));
 vec3 pattern=vec3(0.);
 if(mask>0.&&wp.y<21.)pattern=textureGrad(glassLight,pane+.5,dPaneX,dPaneY).rgb*mask;
 float flicker=.95+.065*sin(clock*8.+p.z)+.045*sin(clock*13.+p.x);
 float cloud=.86+.14*sin(clock*.31+wp.x*.102+wp.z*.07);
 float shelter=(1.-smoothstep(3.,7.,wp.y))*smoothstep(15.,23.,length(p.xz));
 bloom*=flicker*1.36;
 ray*=cloud;window*=cloud;
 outgoingLight*=1.-.34*shelter;
 outgoingLight*=vec3(.44,.62,.99)*(.55+.45*smoothstep(0.,1.,p.y)+ray*.87)+vec3(.25,.66,1.)*window+vec3(1.,.32,.053)*bloom;
 outgoingLight+=vec3(.009,.027,.052)*ray+vec3(.005,.02,.032)*window;
 outgoingLight+=(1.-smoothstep(12.,21.,wp.y))*pattern*cloud*(.16+.43*diffuseColor.rgb)*(.18+.82*abs(N.y));
 outgoingLight+=vec3(.14,.32,.55)*gloss*(.28+ray)*diffuseColor.r;
 outgoingLight+=vec3(.036,.082,.15)*pow(1.-max(0.,dot(N,E)),4.)*max(0.,dot(N,L));
 float upper=smoothstep(9.,23.,wp.y);
 vec2 shaft=vec2(min(abs(p.x-10.),abs(p.x-26.)),abs(p.z-17.));
 float shade=.15+.61*window+2.6/(4.+dot(shaft,shaft));
 outgoingLight+=storm*(.22+.78*upper)*(arenaId>.5&&arenaId<1.5?vec3(.59,.17,.018):vec3(.12,.22,.395))*shade*(.64+.36*abs(N.z));
 if(abs(N.y)<.65){
 // Vertical capillary streaks and soot under the gallery lip.
 vec2 wallUV=vec2(wp.x+wp.z,wp.y);
 vec3 wear=texture2D(muck,abs(fract(wallUV/vec2(18.,96.)+.45)*2.-1.)*.96+.02).rgb;
 float damp=1.-smoothstep(.08,2.2,wp.y+1.7*(wear.g-.5));
 float moss=damp*smoothstep(.4,.64,wear.r);
 float mineral=smoothstep(.56,.71,wear.b)*smoothstep(.2,1.8,wp.y);
 vec3 soot=p-vec3(9.9,5.6,8.);
 float blacken=clamp(3.8/(.9+dot(soot,soot))*(wear.r+.26),0.,1.);
 outgoingLight*=mix(vec3(1.),vec3(.45,.66,.37),moss);
 outgoingLight*=1.-.16*damp-.45*blacken;
 outgoingLight+=mineral*vec3(.026,.025,.023);
 }
 if(N.y>.8){
 vec3 grime=texture2D(muck,wp.xz/vec2(74.,64.)+.5).rgb;
 float soil=smoothstep(.44,.625,grime.r+.055*sin(p.z*.5)+.06*smoothstep(6.,22.,p.x));
 float wet=smoothstep(.51,.61,grime.g+.05*soil);
 float lane=1.-smoothstep(3.3,3.45,p.x+.14*grime.r);
 vec3 tint=mix(vec3(.72,.87,1.),vec3(1.24,.87,.63),smoothstep(.32,.62,grime.b));
 outgoingLight*=mix(tint,vec3(.93,.71,.66),lane*.61);
 outgoingLight*=mix(vec3(1.),vec3(.41,.286,.176),soil*.92);
 outgoingLight*=1.-wet*.33;
 vec3 R=reflect(-E,N);
 float sheen=pow(1.-max(0.,dot(E,N)),3.);
 // Match the reflections to the four nearest braziers and the rose windows.
 vec3 refl=vec3(.053,.119,.208)+vec3(.26,.087,.013)*bloom;
 vec3 D=R*vec3(sign(wp.x),1.,sign(wp.z));
 vec2 warp=(grime.rb-.5)*vec2(.83,.27);
 vec3 f1=vec3(4.7,2.5,16.6)-vec3(p.x,wp.y,p.z);
 vec3 f2=vec3(9.8,4.3,7.6)-vec3(p.x,wp.y,p.z);
 vec2 e1=f1.xz-D.xz*f1.y/max(.09,D.y)+warp;
 vec2 e2=f2.xz-D.xz*f2.y/max(.09,D.y)+warp;
 float fireglint=1./(1.+dot(e1,e1)*2.6)+1./(1.+dot(e2,e2)*1.5);
 refl+=vec3(2.6,.62,.066)*fireglint*flicker;
 float zWall=(30.8-sign(R.z)*wp.z)/max(.1,abs(R.z));
 vec2 roseUV=(wp.xy+R.xy*zWall-vec2(0.,15.)+warp*4.)/15.;
 float rim=1.-smoothstep(.37,.54,length(roseUV));
 refl+=texture2D(glassLight,roseUV+.5,2.).rgb*rim*.68;
 outgoingLight+=wet*(.095+sheen)*refl;
 
 }
 if(arenaId>.5&&arenaId<1.5){
 float r=length(wp.xz);
 float forge=exp(-.34*abs(29.-r))*(.7+.3*sin(clock*5.+p.y));
 float heat=1./(1.+abs(r-6.)*1.2+wp.y*.7)+.42/(1.+abs(r-17.)*2.);
 outgoingLight=outgoingLight*vec3(1.17,.72,.59)+vec3(1.,.235,.035)*(.19*forge+.28*heat)*(diffuseColor.r+.24);
 }else if(arenaId>2.5){
 float fall=length(p.xz-vec2(15.,3.));
 outgoingLight*=vec3(.89,.82,.88)*(.72+.31*smoothstep(2.,30.,p.y));
 outgoingLight+=vec3(.31,.127,.025)/(1.+abs(fall-7.)+p.y*.67);
 }else if(arenaId>1.5){
 float pond=1./(1.+abs(length(wp.xz-sign(wp.x)*vec2(16.,6.))-4.)+.32*p.y);
 outgoingLight=outgoingLight*vec3(.73,1.13,1.06)+vec3(.006,.13,.126)*pond;
 }
 vec3 a=spark.xyz/vec3(1.4,1.6,1.4)-wp,b=source.xyz/vec3(1.4,1.6,1.4)-wp;
 outgoingLight+=vec3(1.,.225,.034)*(spark.w/(1.+dot(a,a))+source.w/(1.+dot(b,b)))*(.14+diffuseColor.rgb);
 #include <opaque_fragment>`)
 }
 return m
}
const wall=rock(32),slate=rock(39,true),trim=rock(49),dark=rock(18)
// Sweep a bevel profile around a rounded rectangle, with continuous stone courses.
function masonry(w,h,d,r){
 const pos=[],norm=[],uv=[],idx=[],edge=Math.min(.105,h*.28,r*.5)
 let dist=0,last
 for(let k=0;k<4;k++)for(let j=0;j<=5;j++){
 let a=(k+j/5)*pi/2,dx=cos(a),dz=sin(a)
 let x=(k===0||k===3?1:-1)*(w/2-r),z=(k<2?1:-1)*(d/2-r)
 let p=V(x+dx*r,0,z+dz*r)
 if(last)dist+=p.distanceTo(last)
 last=p
 for(let [offset,y,ny] of [[edge,-h/2,-1],[0,-h/2+edge,0],[0,h/2-edge,0],[edge,h/2,1]]){
 pos.push(x+dx*(r-offset),y,z+dz*(r-offset));norm.push(dx*(1-Math.abs(ny)),ny,dz*(1-Math.abs(ny)));uv.push(dist/6,(y+h/2)/6)
 }
 }
 for(let j=0;j<4;j++){
 pos.push(...pos.slice(3*j,3*j+3));norm.push(...norm.slice(3*j,3*j+3));uv.push((dist+d-2*r)/6,uv[j*2+1])
 }
 for(let i=0;i<24;i++){
 let a=i*4,b=(i+1)*4
 for(let j=0;j<3;j++)idx.push(a+j,a+j+1,b+j,b+j,a+j+1,b+j+1)
 }
 for(let side of [0,3]){
 let n=pos.length/3
 for(let i=0;i<24;i++){
 let a=(i*4+side)*3
 pos.push(pos[a],pos[a+1],pos[a+2]);norm.push(0,side?1:-1,0);uv.push(pos[a]/6,pos[a+2]/6)
 if(i>1)side?idx.push(n,n+i,n+i-1):idx.push(n,n+i-1,n+i)
 }
 }
 const geo=new T.BufferGeometry()
 for(let [key,array,size] of [['position',pos,3],['normal',norm,3],['uv',uv,2]])geo.setAttribute(key,new T.Float32BufferAttribute(array,size))
 return geo.setIndex(idx)
}
function stone(c,x,y,z,w,h,d,r=0){
 if(r)return mesh(arch,masonry(w,h,d,r),c,x,y,z)
 let geo=cube.clone(),uv=geo.attributes.uv
 for(let i=0;i<24;i++)uv.setXY(i,uv.getX(i)*(i<8?d:w)/6,uv.getY(i)*(i>=8&&i<16?d:h)/6)
 let m=mesh(arch,geo,c,x,y,z);m.scale.set(w,h,d);return m
}
function solid(x,z,w,d,top,bottom=0,c=wall,lip=true){
 const radius=lip?Math.min(1.48,Math.min(w,d)*(w===d?.495:.36)):0
 blocks.push({x0:x-w/2,x1:x+w/2,y0:bottom,y1:top,z0:z-d/2,z1:z+d/2,radius})
 stone(c,x,(top+bottom)/2-(lip?.06:0),z,w,top-bottom-(lip?.12:0),d,radius)
 if(lip){stone(trim,x,top-.12,z,w+.13,.24,d+.13,radius+.065);stone(dark,x,top-.31,z,w+.08,.127,d+.08,radius+.04)}
}
function spire(x,z,y,r,h){
 mesh(arch,new T.ConeGeometry(r,h,12),dark,x,y+h/2,z)
 tube(arch,brass,x,y+h,z,.055,1.4)
 ball(arch,brass,x,y+h+.68,z,.13)
}
function tower(x,z,h,r){
 stone(dark,x,h/2-4,z,2*r,h+8,2*r)
 stone(wall,x,h-1,z,2*r+.5,1.8,2*r+.5)
 spire(x,z,h,r*1.55,r*3.8)
 for(let side of [-1,1])for(let j of [-.45,0,.45]){
 box(arch,0xffa85a,x+j*r,h-2.8,z+side*(r+.02),.16,1.5,.06,false)
 box(arch,0xffa85a,x+side*(r+.02),h-2.8,z+j*r,.06,1.5,.16,false)
 }
}
function windowPane(x,y,z,s,ang=0){
 let g=group(arch);g.position.set(x,y,z);g.rotation.y=ang;g.scale.setScalar(s)
 let halo=glow(scene,0xff972f,x+.6*sin(ang),y+1.65*s,z+.6*cos(ang),s*5.1)
 halo.material.opacity=.23
 for(let i of [-1,0,1]){
 let a=i*.85,h=i?2.7:3.6
 // Tall arched lights with a dark stone surround.
 for(let [r,col,depth] of [[.405,black,.09],[.28,0xffaf52,.125],[.08,0xffefb4,.155]]){
 mesh(g,new T.CircleGeometry(r,18,0,pi),mat(col,false),a,h-.08,depth)
 }
 box(g,black,a,h/2,0,.81,h-.14,.18)
 box(g,0xff8739,a,h/2,.104,.56,h-.15,.04,false)
 box(g,0xffdc7a,a,h*.58,.14,.16,h*.72,.04,false)
 for(let j=1;j<5;j++)box(g,black,a,h*j/5,.17,.62,.044,.04)
 ring(g,black,a,h-.24,.18,.19,.026,false,true)
 }
}
function wheel(x,y,z,r){
 let g=group(arch);g.position.set(x,y,z);g.scale.setScalar(r)
 mesh(g,new T.CircleGeometry(1,64),mat(0xf98032,false))
 for(let i=0;i<12;i++){
 let a=TAU*i/12,q=ring(g,black,.59*cos(a),.59*sin(a),.05,.25,.023,false,true)
 q.scale.set(1.54,.64,1);q.rotation.z=a
 let bar=box(g,black,.5*cos(a),.5*sin(a),.04,1,.026,.05);bar.rotation.z=a
 }
 for(let t of [1,.91,.29,.19])ring(g,black,0,0,.04,t,.046,false,true)
 ring(g,0xffefbc,0,0,.07,.33,.025,false)
 glow(scene,orange,x,y,z+.5,7)
}
export const flames=[]

function torch(x,y,z){
 tube(arch,black,x,y-.4,z,.105,.86);tube(arch,brass,x,y,z,.26,.2)
 flames.push({position:V(x,y+.29,z)})
 
}
// The lower hem moves independently of the rigid gilded mounts.
const hem=new T.MeshStandardMaterial({color:0x741127,side:T.DoubleSide})
hem.onBeforeCompile=s=>{
 s.uniforms.clock=clock
 s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 float wave=sin(clock*2.3+position.x+position.z+uv.y*4.);
 transformed+=normal*(.06+.16*wave)*(1.-uv.y);
 transformed.y+=.09*wave*(1.-uv.y);
 `)
}
function banner(x,z,y,ang=0){
 let g=group(arch);g.position.set(x,y,z);g.rotation.y=ang
 box(g,0x721728,0,.31,0,1.36,3.38,.07)
 const cloth=new T.PlaneGeometry(1.36,1.1,20,5),pos=cloth.attributes.position
 for(let i=0;i<21;i++)pos.setY(105+i,-.36-.23*Math.abs(sin(i*1.34))-(i%5===0?.19:0))
 mesh(g,cloth,hem,0,-1.86,0)

 for(let k of [-1,1])box(g,brass,.58*k,.31,.06,.048,3.38,.04)
 box(g,brass,0,.19,.08,.07,2,.04)
 let q=box(g,brass,0,.4,.07,.55,.55,.04);q.rotation.z=pi/4
 ring(g,brass,0,.4,.09,.47,.04,false,true)
}
function glass(){
 let tex=texture(1024,(c,n)=>{
 c.translate(512,512)
 let colors=['#fdad69','#ffede0','#81ebff','#288bbd','#122f60','#ba3e47','#ff703d']
 c.fillStyle='#101120';c.fillRect(-512,-512,1024,1024)
 function circle(r,w,col){c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
 function petal(y,w,h,col){
 c.beginPath();c.moveTo(0,-y-h);c.bezierCurveTo(w,-y-h*.35,w,-y+h*.35,0,-y+h);c.bezierCurveTo(-w,-y+h*.35,-w,-y-h*.35,0,-y-h)
 c.fillStyle=col;c.fill();c.strokeStyle='#0b1627';c.lineWidth=5;c.stroke()
 }
 for(let j=0;j<32;j++){
 c.rotate(TAU/32)
 petal(433,51,52,colors[j%2?2:0]);petal(433,29,40,colors[j%2?3:5])
 for(let y of [367,489]){c.fillStyle='#fff3c2';c.beginPath();c.arc(0,y,6,0,TAU);c.fill()}
 }
 for(let j=0;j<16;j++){
 c.rotate(TAU/16);petal(213,65,154,'#99ecff');petal(230,53,116,'#277fbb');petal(246,40,78,'#123158');petal(246,25,44,'#ffd78a')
 c.rotate(pi/16);petal(310,41,51,'#e85e45');petal(310,23,32,'#ffe0a2');c.rotate(-pi/16)
 }
 for(let i of [87,104,356,378,480,498])circle(i,5,'#ffbd6a')
 for(let j=0;j<8;j++){c.rotate(pi/4);petal(49,29,38,'#ff9661')}
 circle(25,32,'#fff6cc')
 for(let i=0;i<6500;i++){c.fillStyle=rnd()<.5?'#ffffff27':'#13082030';c.fillRect(rnd()*n-512,rnd()*n-512,rnd()*6,rnd()*8)}
 })
 return new T.MeshBasicMaterial({map:tex,fog:false})
}
const stained=glass()
stained.userData.kind='glass'
// Brief distant silhouettes crossing the light beyond the rose windows.
stained.onBeforeCompile=s=>{
 s.uniforms.clock=clock
 s.fragmentShader='uniform float clock;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 float fly=mod(clock+3.,32.)-12.;
 if(abs(fly)<2.){
 for(int i=0;i<3;i++){
 float j=float(i);
 vec2 q=vMapUv-vec2(.5+.42*fly-.089*j,.66+.055*sin(j*4.+fly));
 float wing=abs(q.x)*32.;
 float curve=wing*(.024*sin(clock*13.+j)-.013*wing);
 float bird=1.-smoothstep(.002,.007,abs(q.y-curve)+.006*wing);
 outgoingLight*=1.-bird*.94;
 }
 }
 #include <opaque_fragment>`)
}
for(const c of [0xffaf52,0xffefb4,0xff8739,0xffdc7a,0xf98032,0xff7121,0xffdb7e])mat(c,false).userData.kind='glass'
for(const c of [brass,black,0xb5a99b])mat(c).userData.kind='metal'
const oak=mat(0x533024)
oak.userData.kind='wood'
function rose(x,y,z,r,ang){
 let g=group(arch);g.position.set(x,y,z);g.rotation.y=ang
 mesh(g,new T.CircleGeometry(r,80),stained)
 for(let f of [1.015,1.072,1.12])ring(g,f===1.072?brass:dark,0,0,0,r*f,r*.025,false,true)
 let a=glow(scene,0x67caff,x+.6*sin(ang),y,z+.6*cos(ang),r*3.7);a.material.opacity=.48
}
function vault(x,y,z,w,h,angle=0){
 let g=group(arch);g.position.set(x,y,z);g.rotation.y=angle
 const segments=arenaId.value===3?10:20
 for(let k of [-1,1]){
 let curve=new T.QuadraticBezierCurve3(V(k*w,0,0),V(k*w,h*.63,0),V(0,h,0))
 mesh(g,new T.TubeGeometry(curve,segments,.34,segments===10?6:8,false),trim)
 for(let sign of [-1,1])mesh(g,new T.TubeGeometry(curve,segments,.075,segments===10?4:6,false),brass,0,0,sign*.34)
 }
}
function pier(x,z,h){
 solid(x,z,2,2,h,0,dark)
 for(let k of [-1,1])for(let j of [-1,1])tube(arch,wall,x+k*.63,h/2,z+j*.63,.215,h)
 for(let y of [.32,1,h-1,h-.32]){
 stone(trim,x,y,z,2.45,.29,2.45,1.22)
 tube(arch,brass,x,y+.19,z,1.21,.08)
 }
}
export function court(){
 arch=group();flames.length=0
 if(arenaId.value===3)twinSaints()
 else if(arenaId.value){
 stone(slate,0,-.55,0,74,1.1,64)
 solid(0,0,74,64,28,27,dark,false)
 if(arenaId.value===1)bellfoundry()
 else mourning()
 }else{
 scene.add(cam,new T.HemisphereLight(0xb8d3ff,0x643441,1.25))
 scene.fog=new T.FogExp2(0x354362,.013)
 let sun=new T.DirectionalLight(0xffcf9b,1.57);sun.position.set(-28,30,-19);scene.add(sun)
 stone(slate,0,-.55,0,74,1.1,64)
 solid(0,0,74,64,28,27,dark,false)
 for(let s of [-1,1]){
 solid(0,s*32,74,2,27,0,dark,false)
 solid(s*37,0,2,62,27,0,dark,false)
 rose(0,15,s*30.87,7.4,s>0?pi:0)
 rose(s*35.9,16,0,5,-s*pi/2)
 for(let k of [-1,1]){
 solid(k*19,s*26,21,7,6.5,5.6)
 pier(k*11,s*26,5.6);pier(k*26,s*26,5.6)
 pier(k*11,s*29,23)
 banner(k*11,s*27.8,10,s>0?pi:0)
 for(let i=0;i<3;i++)windowPane(k*(15+6*i),9,s*30.83,2.4,s>0?pi:0)
 vault(k*21,17,s*30,8.7,7)
 windowPane(k*4,1,s*30.7,1.32,s>0?pi:0)
 for(let j of [13,23])windowPane(35.85*s,10,j*k,2.6,-s*pi/2)
 solid(s*28,k*15,10,12,3.4)
 solid(s*16.7,k*16,4.3,5.2,2.4)
 pier(s*10,k*9,12)
 solid(s*6.5,k*9,5,2,1.56)
 torch(s*9.8,3.6,k*7.6)
 banner(s*10,k*7.89,6.8,k>0?pi:0)
 for(let z of [6,19]){
 pier(s*32,k*z,20)
 banner(s*30.89,k*z,13,-s*pi/2)
 }
 for(let i=0;i<13;i++)solid(k*20.8,s*(15.3+i*.57),3,.59,(i+1)*.497,0,wall,false)
 }
 solid(s*30,0,9,17,8.6,7.7)
 solid(s*17,0,14,6,5.6,4.85)
 solid(s*10,0,2,6,5.6)
 solid(s*23,0,3,6,5.6)
 solid(s*10,0,3.9,20,12.15,11.32)
 vault(s*10,6,0,9,5.5,pi/2)
 for(let j of [-1,1]){
 if(s>0)vault(0,12,j*9,10,10)
 vault(s*21,12,j*9,11,10)
 }
 }
 for(let z of [-9,9]){
 for(let x of [-10,10]){tube(arch,trim,x,17,z,.62,10);spire(x,z,22,1,3)}
 }
 for(let x of [-1,1])for(let z of [-1,1]){
 solid(x*4.7,z*17,4,3,1.65)
 torch(x*4.7,1.9,z*16.6)
 // Oak altar facing with metal studs.
 for(let j=-3;j<=3;j++){
 box(arch,oak,x*4.7+j*.39,.83,z*15.48,.38,1.18,.075)
 for(let y of [.38,1.3])ball(arch,brass,x*4.7+j*.39,y,z*15.43,.045)
 }
 // Spent votives on the altar, with wax pools, cooled runs and dark wicks.
 for(let j=0;j<3;j++){
 let u=x*(5.46+.225*j),v=z*(16.34+j*.33),h=[.21,.34,.13][j]
 tube(arch,0xead197,u,1.65+h/2,v,.091,h)
 tube(arch,black,u,1.675+h,v,.012,.054)
 ball(arch,0xd2aa77,u,1.661,v,.12).scale.set(.164,.022,.131)
 for(let i=0;i<3;i++)ball(arch,0xffdfa1,u+.086*sin(i*2),1.65+h*.72,v+.086*cos(i*2),.026).scale.y=h*(.24+.09*i)
 }
 }
 for(let r of [4,4.3,6.6,7,7.1])ring(arch,brass,0,.01,0,r,.033,true,true)
 for(let j=0;j<32;j++){let a=j*TAU/32
 box(arch,brass,5.45*sin(a),.019,5.45*cos(a),.06,.024,2.38).rotation.y=a
 }
 }
 // Painted light pools on the worn flagstones.
 relics()
 let pool=texture(512,(c,n)=>{
 c.translate(256,256)
 let grad=c.createRadialGradient(0,0,4,0,0,256)
 grad.addColorStop(0,'#ffdbc498');grad.addColorStop(.35,'#ff7a4050');grad.addColorStop(1,'#ff482200')
 c.fillStyle=grad;c.fillRect(-256,-256,512,512)
 })
 let lamp=new T.MeshBasicMaterial({map:pool,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 let lights=group();for(let f of flames){
 let {x,y,z}=f.position
 mesh(lights,new T.PlaneGeometry(12,12),lamp,x,.021,z).rotation.x=-pi/2
 }
 batch(lights);let reflection=new T.MeshBasicMaterial({map:stained.map,transparent:true,opacity:.065,blending:T.AdditiveBlending,depthWrite:false})
 if(arenaId.value!==3)for(let k of [-1,1]){let m=mesh(scene,new T.CircleGeometry(7,48),reflection,0,.018,k*20);m.rotation.x=-pi/2;m.scale.y=1.54}
 // Contact shadows and gilded bosses on the altar fronts.
 let soft=texture(128,(c,n)=>{
 let g=c.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#080211f9');g.addColorStop(.54,'#050313aa');g.addColorStop(1,'#06031300')
 c.fillStyle=g;c.fillRect(0,0,n,n)
 })
 let shade=new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false})
 let shadows=group()
 for(let b of blocks)if(!b.y0&&b.y1>1&&b.y1<25&&b.x1-b.x0>1&&b.z1-b.z0>1){
 let m=mesh(shadows,new T.PlaneGeometry((b.x1-b.x0)*1.8+2,(b.z1-b.z0)*1.8+2),shade,(b.x1+b.x0)/2,.025,(b.z1+b.z0)/2)
 m.rotation.x=-pi/2
 }
 batch(shadows)
 if(!arenaId.value){
 for(let k of [-1,1])for(let j of [-1,1]){
 for(let off of [-.68,0,.68]){
 let x=k*4.7+off,z=j*18.54
 let emblem=box(arch,brass,x,.8,z,.41,.41,.07);emblem.rotation.z=pi/4
 box(arch,brass,x,.8,z,.045,1.27,.05)
 }
 for(let y of [.25,1.29])box(arch,brass,k*4.7,y,j*18.54,1.86,.048,.05)
 banner(k*10,j*8.4,15,j>0?pi:0)
 }
 for(let j of [-1,1]){
 let z=j*18
 tube(arch,black,0,23,z,.048,8)
 for(let h=0;h<8;h++)box(arch,brass,0,19,z,.075,.085,5).rotation.y=h*pi/8
 ring(arch,brass,0,19,z,.77,.07,true,true)
 for(let rad of [1.68,2.5])ring(arch,brass,0,19,z,rad,.08,true,true)
 for(let i=0;i<12;i++){
 let a=i*TAU/12,x=2.5*sin(a),q=z+2.5*cos(a)
 tube(arch,brass,x,19.23,q,.085,.45)
 tube(arch,0xf8c480,x,19.485,q,.087,.236)
 tube(arch,black,x,19.63,q,.018,.083)
 for(let j=0;j<3;j++){
 let a=2.1*j+i,h=.036+.085*(1+sin(i+j))
 ball(arch,0xe8b779,x+.083*cos(a),19.586-h*.5,q+.083*sin(a),.035).scale.y=h*.56
 }
 }
 glow(scene,0xff9536,0,19.5,z,8).material.opacity=.42
 }
 }
 batch(arch,true);arch.name="masonry"
 arch.updateMatrixWorld(true)
 arch.traverse(o=>{o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false})
}

// Static geometry is merged once per arena. The material clock and muzzle
// uniforms are shared, so a map switch does not introduce a second render loop.
function cable(a,b,r,c){
 const d=b.clone().sub(a),m=tube(arch,c,0,0,0,r,d.length())
 m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())
}
function curved(inner,outer,lo,hi,start,end,c,x=0){
 const path=new T.Shape()
 path.absarc(0,0,outer,start,end,false)
 path.absarc(0,0,inner,end,start,true);path.closePath()
 const geo=new T.ExtrudeGeometry(path,{depth:hi-lo,curveSegments:48,bevelEnabled:false})
 const uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/6,uv.getY(i)/6)
 mesh(arch,geo,c,x,lo,0).rotation.x=-pi/2
}
function bellfoundry(){
 scene.fog=new T.FogExp2(0x582c35,.021)
 scene.add(new T.HemisphereLight(0xffcfac,0xbc4b29,1.38))
 const sun=new T.DirectionalLight(0xffdeb7,2.05);sun.position.set(16,30,-14);scene.add(sun)
 const bronze=new T.MeshStandardMaterial({color:0xbe6834,metalness:.52,roughness:.38})
 const fire=mat(0xff7121,false),hot=mat(0xffdb7e,false)
 bronze.userData.kind='metal'
 const links=bronze.clone()
 links.onBeforeCompile=s=>{
 s.uniforms.clock=clock
 s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 transformed.xz+=vec2(.065,.045)*sin(clock*1.42+position.x*.07)*sin((position.y-10.)*.19);
 `)
 }
 curved(29.1,30.2,0,27,0,TAU,wall)
 for(let h of [1,10,10.42,21,24,25])ring(arch,h===10?bronze:trim,0,h,0,29,.24,true,true)
 for(let i=0;i<24;i++){
 const a=i*TAU/24,x=sin(a),z=cos(a)
 const g=group(arch);g.position.set(28.95*x,0,28.95*z);g.rotation.y=a+pi
 for(const h of [2,13]){
 box(g,black,0,h+3,0,5.2,6.2,.38)
 for(let j=-3;j<=3;j++){
 const tall=5.4-j*j*.18
 box(g,fire,j*.67,h+tall/2,.22,.48,tall,.09)
 box(g,hot,j*.67,h+tall*.28,.3,.21,tall*.55,.05)
 }
 for(let j=1;j<4;j++)box(g,black,0,h+1.38*j,.38,5,.13,.16)
 }
 vault(x*28.4,12,z*28.4,3.6,9,a)
 tube(arch,dark,28.5*sin(a+pi/24),13,28.5*cos(a+pi/24),.66,26)
 if(i%2===0){
 glow(scene,0xff5613,x*27.9,15,z*27.9,12).material.opacity=.45
 cable(V(28*x,22,28*z),V(5*x,26,5*z),.38,dark)
 }
 }
 // Twin crescent galleries with a clear lower passage beneath them.
 for(let k of [-1,1]){
 const a=k===1?0:pi
 for(const [bottom,top,r,c] of [[3.92,4.78,20,wall],[4.78,5,19.9,trim],[4.18,4.27,19.92,bronze]])
 curved(r,29,bottom,top,a+.37,a+pi-.37,c)
 curved(21.5,29,5,8,a+1.27,a+pi-1.27,dark)
 curved(21.4,29,7.81,8,a+1.27,a+pi-1.27,bronze)
 for(let j=-5;j<=5;j++){
 const u=j*.218,x=21.6*sin(u),z=k*21.6*cos(u)
 if(j%2===0)solid(x,z,1.55,1.55,4.2,0,dark)
 if(Math.abs(j)===2||Math.abs(j)===4)torch(x,5.5,z)
 }
 for(let j=0;j<11;j++)solid(k*22,k*(1.25+j*.79),4.4,.8,(j+1)*5/11,0,wall,false)
 // Rise from the lower crescent onto the high landing.
 for(let j=0;j<7;j++)solid(k*(11.6-j*.69),k*24,.71,4.4,5+(j+1)*3/7,4.95,trim,false)
 for(let j of [-1,1]){
 let x=j*12,z=k*12
 solid(x,z,5.5,5.5,4,0,dark)
 for(let h of [.24,3.42,3.86])ring(arch,bronze,x,h,z,2.92,.125,true,true)
 torch(x,4.04,z);glow(scene,0xff7b22,x,4.88,z,5).material.opacity=.58
 }
 }
 for(const r of [7,7.32,9,16.85,17.3,19.6])ring(arch,brass,0,.014,0,r,.042,true,true)
 for(let i=0;i<48;i++){
 const a=i*TAU/48
 curved(16.92,17.22,.013,.028,a,a+.103,fire)
 box(arch,brass,8.17*sin(a),.02,8.17*cos(a),.08,.03,1.05).rotation.y=a
 }
 // The great bell and the iron crown that suspends it.
 const profile=[[.01,.8],[6.36,.8],[6.55,1],[6.49,1.35],[5.85,1.9],[5.18,3.2],[4.75,5.6],[4.5,7.8],[4.34,8.35],[3.87,9],[2.4,9.63],[1.5,9.76],[1.5,10],[.01,10]]
 mesh(arch,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),96),bronze)
 for(const [r,y,h] of [[6.6,0,1.4],[5.65,1.4,2.5],[5,2.5,4.8],[4.63,4.8,8.5],[3.5,8.5,9.5],[1.5,9.5,10]]){
 blocks.push({x0:-r,x1:r,z0:-r,z1:r,y0:y,y1:h,radius:r})
 }
 tube(arch,dark,0,.39,0,6.67,.78)
 for(const [y,r] of [[.72,6.6],[1.27,6.48],[1.8,5.95],[3.27,5.2],[6.3,4.68],[7.8,4.5],[8.12,4.45],[9.64,2.4]])
 ring(arch,y===.72?fire:brass,0,y,0,r,.11,true,y!==.72)
 for(let j=0;j<20;j++){
 const a=TAU*j/20,g=group(arch);g.rotation.y=a
 const mark=box(g,brass,0,4.9,4.95,.7,.7,.17);mark.rotation.z=pi/4
 box(g,brass,0,4.9,4.91,.09,2.34,.17).rotation.x=-.166
 box(g,fire,0,4.9,5.06,.29,.29,.08,false).rotation.z=pi/4
 }
 for(let i=0;i<4;i++){
 const a=i*pi/2
 for(let j=0;j<17;j++){
 const q=ring(arch,links,sin(a)*(1.55+j*.31),10+j*.93,cos(a)*(1.55+j*.31),.39,.095,false,true)
 q.scale.y=1.64;q.rotation.set(.31,a,0);q.rotateY(j%2*pi/2)
 }
 }
 for(const r of [3,6.6,8,12])ring(arch,brass,0,25.8,0,r,.21,true,true)
 mesh(arch,new T.CircleGeometry(8,80),mat(0xffd69f,false),0,26.6,0).rotation.x=pi/2
 glow(scene,0xff9d4d,0,24,0,21).material.opacity=.6
}
function mourning(){
 scene.fog=new T.FogExp2(0x263d52,.018)
 scene.add(new T.HemisphereLight(0xb3eaff,0x6b465b,1.46))
 const moon=new T.DirectionalLight(0xd3eaff,2.2);moon.position.set(-22,40,8);scene.add(moon)
 const jade=mat(0x76ffe2,false),silver=0xb5a99b
 const pool=new T.MeshStandardMaterial({color:0x126c75,roughness:.13,metalness:.42})
 pool.userData.kind='water'
 // Reflect the rose glass in the basin without rendering a second camera.
 pool.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{clock,storm,roseGlass:{value:stained.map},ripples:{value:muck}})
 s.vertexShader='varying vec3 basin;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n basin=position/vec3(1.4,1.6,1.4);')
 s.fragmentShader='varying vec3 basin; uniform float clock,storm;uniform sampler2D roseGlass,ripples;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 eye=normalize(cameraPosition/vec3(1.4,1.6,1.4)-basin);
 vec2 st=basin.xz/14.;
 vec2 swell=texture2D(ripples,fract(st+clock*vec2(.009,.017))).rg
           +texture2D(ripples,fract(st.yx*.7-clock*vec2(.019,.012))).gr-1.;
 vec3 reflected=reflect(-eye,normalize(vec3(swell.x*.23,1.,swell.y*.23)));
 float z=sign(reflected.z)*14.6;
 vec2 uv=(basin.xy+reflected.xy*(z-basin.z)/(reflected.z+.0001)-vec2(0.,16.7))/10.;
 vec3 pane=texture2D(roseGlass,clamp(uv+.5,.0,1.),1.).rgb*(1.-smoothstep(.42,.51,length(uv)));
 float edge=abs(length(basin.xz-sign(basin.x)*vec2(16.,6.))-3.62);
 float sheen=pow(1.-max(0.,eye.y),3.);
 outgoingLight=outgoingLight*.35+vec3(.025,.092,.11)*(.46+swell.x+.67*storm+sheen)
 +pane*(.33+sheen)+vec3(.046,.34,.28)*(.13+swell.y*.24)/(edge+.34);
 #include <opaque_fragment>`)
 }
 const pale=stained.clone();pale.color.setHex(0x83ffed)
 for(const s of [-1,1]){
 // Offset enclosures joined by a low arch and two open flanks.
 solid(0,s*29.5,74,5,27,0,dark,false)
 solid(s*35.5,0,1,62,27,0,dark,false)
 solid(s*21.5,-s*22.5,27,9,27,0,wall,false)
 solid(s*3,-s*26,10,8,27,0,wall,false)
 solid(0,s*10,8,10,9,0,wall)
 solid(s*16,s*6,6.8,6.8,3.9,0,dark)
 for(const [x,z] of [[21,-13],[9,5]])solid(s*x,s*z,4.85,4.85,3,0,wall)
 solid(s*21,s*22.5,28,8.9,5,0,wall)
 solid(s*31,s*7,8,22,5,0,wall)
 for(let i=0;i<11;i++)solid(s*31,s*(-13.5+i*.91),8,.92,(i+1)*5/11,0,wall,false)
 for(let i=0;i<4;i++){
 const x=s*(10.5+7*i)
 pier(x,s*25.8,23)
 vault(x+s*3.5,7,s*25.8,3.5,8.6)
 windowPane(x+s*3.5,7,s*26.75,1.88,s>0?pi:0)
 banner(x,s*24.67,12,s>0?pi:0)
 }
 for(let j=0;j<3;j++){
 const z=s*(j*7-2)
 vault(34.5*s,6,z,3.5,10,pi/2)
 windowPane(s*34.75,6,z,2,-s*pi/2)
 }
 for(let j of [-1,1]){
 const x=s*(21+j*7)
 vault(x,3,-s*17.5,6.8,16)
 for(let i=-1;i<=1;i++){
 let k=i?7:10
 const pane=mesh(arch,new T.CircleGeometry(1.88,48),pale,x+i*3.7,k,-s*17.35)
 pane.rotation.y=s>0?0:pi;pane.scale.y=1.66
 }
 pier(x-6.5*s,-s*16.6,22)
 }
 for(const z of [-12,-6,3,11])torch(26.6*s,z< -5?2.1:5.35,z*s)
 for(const z of [6.5,13.5]){
 for(const side of [-1,1]){torch(4.16*side,2.2,s*z);banner(4.08*side,s*z,6,side*pi/2)}
 }
 rose(0,16.7,s*15.18,5,s>0?0:pi)
 vault(0,9,s*15.09,4,14)
 rose(0,16.7,s*14.1,5,s>0?pi:0)
 for(let i=-1;i<=1;i+=2)tube(arch,dark,i*3.76,15.6,s*14.4,.36,13.5)
 // Moonlit reliquaries surrounded by shallow reflecting basins.
 const x=s*16,z=s*6
 tube(arch,pool,x,.027,z,5.7,.042)
 for(let r of [3.56,5.52,5.76])ring(arch,silver,x,.07,z,r,.078,true,true)
 for(let i=0;i<16;i++){
 const a=i*TAU/16
 const m=box(arch,brass,x+4.65*sin(a),.07,z+4.65*cos(a),.12,.045,1.48)
 m.rotation.y=a
 }
 for(let y of [.37,3.34,3.92])ring(arch,silver,x,y,z,3.61,.142,true,true)
 ring(arch,jade,x,3.62,z,3.61,.046)
 for(let j=0;j<8;j++){
 const a=j*pi/4,g=group(arch);g.position.set(x+3.31*sin(a),1.82,z+3.31*cos(a));g.rotation.y=a
 box(g,brass,0,0,0,.08,2.15,.13)
 box(g,jade,0,.34,.09,.45,.45,.055,false).rotation.z=pi/4
 }
 for(const r of [2.4,2.7,3.19])ring(arch,r===2.7?jade:silver,x,4.15,z,r,.075,true,r!==2.7)
 glow(scene,0x51ffd8,x,4.55,z,7).material.opacity=.31
 // Tall cypresses against the pale tracery.
 for(const [xx,zz,y] of [[7,24,0],[26,24,5],[32,14,5],[33,-15,0]]){
 const x=s*xx,z=s*zz
 tube(arch,black,x,y+4,z,.31,8)
 for(let i=0;i<11;i++){
 let m=mesh(arch,new T.SphereGeometry(1,12,9),i%2?0x193435:0x12272e,x+.24*sin(i*2),y+3+i*.68,z+.27*cos(i*2))
 m.scale.set(1.15-.07*i,3.3,1.1-.068*i)
 }
 }
 }
 solid(0,0,8,10,9,7.9,trim,false)
 for(let s of [-1,1]){
 vault(s*4,2,0,5,5.75,pi/2)
 for(let z of [-1,1])pier(s*4.5,z*5.6,10)
 for(let j of [-1,1]){
 pier(s*16,j*14,15)
 vault(s*16,14,j*7,7,10,pi/2)
 if(s===1)vault(0,14,j*14,16,10)
 }
 pier(s*16,0,15)
 }
}

// The two chapels meet at an open waist. Their saints face each other.
function twinSaints(){
 scene.fog=new T.FogExp2(0x354362,.016)
 scene.add(new T.HemisphereLight(0xc5d9ff,0x9a5861,1.48))
 const key=new T.DirectionalLight(0xffdda9,2.04)
 key.position.set(-6,22,-23);scene.add(key)
 stone(slate,0,-.55,0,74,1.1,48)
 solid(0,0,74,48,47,46,dark,false)
 // Reuse the court's mipmapped grunge. No per-frame texture work.
 const mineral=color=>{
 const material=new T.MeshLambertMaterial({color})
 material.onBeforeCompile=shader=>{
 shader.uniforms.patina={value:muck}
 shader.vertexShader='varying vec3 chip;varying float occlusion;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nchip=position;occlusion=clamp(uv.x,.03,1.);')
 shader.fragmentShader='uniform sampler2D patina;varying vec3 chip;varying float occlusion;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 uvStone=vec2(chip.x+chip.z,chip.y)*.091;
 vec3 stain=texture2D(patina,abs(fract(uvStone)*2.-1.)).rgb;
 float pits=texture2D(patina,abs(fract(uvStone*vec2(2.1,.64))*2.-1.)).g;
 diffuseColor.rgb*=clamp((stain.r+pits-.45)*1.6,.16,1.47)*(.09+occlusion)*mix(vec3(.53,.38,.32),vec3(1.),smoothstep(.3,.6,stain.g));`)
 }
 return material
 }
 const chainLink=new T.TorusGeometry(.139,.037,4,7)
 const drop=new T.SphereGeometry(1,8,6)
 const gold=mineral(0xb08046),ivory=0x968064
 function drum(x,z,r,lo,hi,c){
 mesh(arch,new T.CylinderGeometry(r,r,hi-lo,64),c,x,(hi+lo)/2,z)
 }
 function contact(x,z,r,y0,y1){
 blocks.push({x0:x-r,x1:x+r,z0:z-r,z1:z+r,radius:r,y0,y1})
 }
 for(let s of [-1,1]){
 const x=15*s,z=3*s,start=s>0?0:pi,span=Math.acos(-.75)
 curved(20,21,0,46,start-span,start+span,wall,x)
 for(let y of [1,2,19,36,44])curved(19.78,20.06,y,y+.36,start-span,start+span,trim,x)
 for(let j=-4;j<=4;j++){
 const a=start+span*j/4.5,u=cos(a),v=sin(a),ang=-pi/2-a
 if(j%2===0)rose(x+18.86*u,27,18.86*v,5.1,ang)
 else windowPane(x+19.35*u,14,19.35*v,2.8,ang)
 const b=a+span/9,dx=cos(b),dz=sin(b)
 vault(x+19.5*u,1,19.5*v,4.45,11.5,ang)
 tube(arch,trim,x+20*dx,18,20*dz,.32,36)
 const arc=new T.QuadraticBezierCurve3(V(x+19.95*dx,35,19.95*dz),V(x+19*dx,46,19*dz),V(x,45.8,0))
 mesh(arch,new T.TubeGeometry(arc,10,.18,5),trim)
 }
 for(let r of [3,6,11])ring(arch,gold,x,45.75,0,r,.12,true,true)
 for(let r of [7.4,7.65,11.9,12.5])ring(arch,brass,x,.015,z,r,.035,true,true)
 contact(x,z,7,0,3)
 drum(x,z,7,0,3,dark)
 for(let y of [.27,2.52,2.87])ring(arch,gold,x,y,z,6.98,.09,true,true)
 const g=group(arch),robe=mineral(s>0?0x82796a:0x414048),light=s>0?0xe39241:0x8aa8ad
 g.position.set(x,0,z);g.rotation.y=-s*1.78
 // Fold a succession of radial sections into a shroud. The upper sections
 // retreat behind the lip of the hood, forming a recessed, unlit cavity.
 function drape(rows,material,hood=false){
 const geo=new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),128)
 const p=geo.attributes.position,uv=geo.attributes.uv
 for(let i=0;i<p.count;i++){
 const [r,y,sag=0,opening=0,forward=0]=rows[i%rows.length]
 const a=TAU*Math.floor(i/rows.length)/128,u=sin(a),v=cos(a)
 const phase=18*a+.48*sin(7*a+y*.39)+1.32*sin(4*a+.18*y)
 const crease=.075*cos(phase)+.042*cos(31*a+.2*y)+.075*sin(8*a-y*.2)
 const lip=opening*Math.exp(-u*u*4.5)*Math.max(0,v)
 const k=r*(1+crease*(hood?.58:1))
 p.setXYZ(i,k*u*(hood?.89:1),y-sag*(v*v+.11*sin(7*a)),k*v+forward-lip)
 uv.setXY(i,.55+.28*crease*10-.39*lip,.5)
 }
 geo.computeVertexNormals()
 mesh(g,geo,material)
 }
 drape([[4.73,2.95],[4.69,3.25,.22],[4.21,5,.6],[3.95,7,.85],[3.31,10,1.2],[3,12],[3.42,14],[0,15]],robe)
 drape([[4.04,10,2.55],[4.08,10.25,2.62],[4.14,12,2.52],[4.23,13.6,2.12],[4.01,14.5,1.24],[3.7,15.05,.72],[2.32,15.68],[0,16]],robe)
 drape([[3.6,14.8,1.7],[3.56,15,1.68],[2.85,15.65,1.37,.42],[2.5,16.1,.83,1.7],[2.28,16.9,.47,2.5],[2.14,18,.18,2.45],[1.97,18.75,0,2.1,.24],[1.78,19.07,-.12,1.55,.51],[1.67,19.22,-.25,0,.7],[1.52,19.58,-.14,0,.6],[1.14,20,0,0,.31],[.6,20.26],[0,20.46]],robe,true)
 const hollow=mat(0x050406,false)
 mesh(g,new T.CylinderGeometry(.79,1.05,3.92,20),hollow,0,17,.39)
 contact(x,z,4.65,3,6);contact(x,z,4.12,6,14.8);contact(x,z,2.22,14.8,20.4)
 // A corroded iron monstrance with a broken pattern of hammered rays.
 for(const r of [3.78,4.26])ring(g,brass,0,17.12,-1.52,r,.12,false,true)
 ring(g,light,0,17.12,-1.52,3.94,.034,false)
 for(let i=0;i<64;i++){
 const a=TAU*i/64,h=(i%8===0?3.55:i%2?.66:1.66)*(.73+.4*rnd())
 mesh(g,new T.ConeGeometry(i%4?.105:.19,h,5),gold,(4.03+h*.5)*sin(a),17.12+(4.03+h*.5)*cos(a),-1.52).rotation.z=-a
 }
 // Heavy chains hung from shoulder clasps; low-sided links are merged once.
 for(let k of [-1,1]){
 mesh(g,new T.OctahedronGeometry(.56),gold,k*2.86,13.75,3.02).scale.y=1.52
 for(let i=0;i<15;i++){
 const t=i/15
 const link=mesh(g,chainLink,brass,k*2.86*t,11.6+2.15*t*t,4.65-1.63*t*t)
 link.rotation.set(i%2?.95:0,k*t*.69,k*t*.85,'YZX');link.scale.x=1.32
 }
 }
 mesh(g,new T.OctahedronGeometry(.64),gold,0,11.51,4.72).scale.set(1,1.83,.51)
 mesh(g,new T.OctahedronGeometry(.24),light,0,11.51,5.02,false).scale.y=2.45
 for(let i=-2;i<=2;i++){
 const h=6.65-Math.abs(i)*1.6
 mesh(g,new T.ConeGeometry(.13,h,5),brass,.22*i,11.34-h*.5,4.72).rotation.z=pi
 }
 // Bound folios form a landing on the outside lane.
 solid(23*s,4*s,6,12,5,0,0x643526)
 for(let y of [.6,2.2,3.8]){
 stone(0xc09770,23*s,y,4*s,6.07,1.14,12.04,1.51)
 for(let j of [-1,1])stone(brass,23*s,y+j*.58,4*s,6.23,.12,12.24,1.53)
 }
 for(let j of [-1,1])box(arch,gold,23*s,5.02,4*s+3.5*j,5.99,.06,.33)
 for(let i=0;i<2;i++){
 const cx=2*s,cz=(10+3.45*i)*s,h=i?7:12,r=i?1.42:1.89
 contact(cx,cz,r,0,h);drum(cx,cz,r,0,h,ivory)
 for(let j=0;j<21;j++){
 let a=j*2.4,l=.25+2*rnd()**3
 mesh(arch,drop,ivory,cx+r*cos(a),h-l,cz+r*sin(a)).scale.set(.18,l,.18)
 }
 for(let y of [.2,.58,1.5])ring(arch,brass,cx,y,cz,r,.11,true,true)
 tube(arch,black,cx,h+.22,cz,.11,.53)
 flames.push({position:V(cx,h+.97,cz),size:2.6})
 glow(scene,orange,cx,h+1,cz,11).material.opacity=.53
 }
 }
}

// Props are authored in the same units as the architecture, then merged into
// the static surface index. Slopes get low stepped cores for side contacts.
function relics(){
 // Two mipmapped wear samples on the oversized metalwork.
 const pitted=color=>{
 const metal=new T.MeshStandardMaterial({color,metalness:.29,roughness:.61})
 metal.userData.kind='metal'
 metal.onBeforeCompile=s=>{
 s.uniforms.grit={value:muck}
 s.vertexShader='varying vec3 metalPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmetalPos=position;')
 s.fragmentShader='varying vec3 metalPos;uniform sampler2D grit;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 p=vec2(metalPos.x+.67*metalPos.z,metalPos.y+.39*metalPos.z);
 vec3 wear=texture2D(grit,abs(fract(p*.077)*2.-1.)).rgb;
 float grain=texture2D(grit,abs(fract(p*.36)*2.-1.)).g;
 diffuseColor.rgb*=clamp(.25+wear.r+grain*.6,.28,1.36)*mix(vec3(.36,.47,.42),vec3(1.),smoothstep(.21,.59,wear.g));`)
 }
 return metal
 }
 const bronze=pitted(0xbc834a),iron=pitted(0x554853),edge=pitted(0xe7b864)
 function core(x,z,w,d,top,base=0,radius=0){
 blocks.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,y0:base,y1:top,radius})
 }
 function wheelLink(x,y,z,r,angle){
 const m=mesh(arch,new T.TorusGeometry(r,.21,7,32),iron,x,y,z)
 m.scale.y=1.43;m.rotation.y=angle
 for(let k of [-1,1])core(x+k*r*cos(angle),z-k*r*sin(angle),.43,.43,y+.56*r,y-.56*r,.21)
 }
 function slope(x,z,length,depth,low,high){
 for(let i=0;i<16;i++){
 const u=i/16,y=low+(high-low)*(high>low?u:u+1/16)
 core(x+(u-.46875)*length,z,length/16,depth,Math.max(.04,y-.12))
 }
 const g=group(arch)
 g.position.set(x,(high+low)/2,z);g.rotation.z=Math.atan2(high-low,length)
 return g
 }
 if(arenaId.value===3){
 // Split baptismal font at the crossing. Low lips let the player run through.
 for(let k of [-1,1]){
 const a=pi/2*k
 curved(3.16,3.82,.01,.49,a-.91,a+.91,trim)
 curved(3.09,3.89,.48,.54,a-.91,a+.91,bronze)
 for(let j=-4;j<=4;j++)core(3.48*cos(a+j*.2),3.48*sin(a+j*.2),.71,.71,.54,0,.23)
 // Openwork censer on the inner approach, with a clear firing gap.
 const u=7.2*k,v=-8.3*k
 tube(arch,iron,u,.31,v,1.71,.62);core(u,v,3.4,3.4,.62,0,1.7)
 for(let i=0;i<8;i++){
 const a=i*pi/4+.35,x=u+1.5*cos(a),z=v+1.5*sin(a)
 tube(arch,bronze,x,1.65,z,.11,2.34)
 core(x,z,.22,.22,2.82,.6,.11)
 }
 for(let y of [.61,2.79])ring(arch,edge,u,y,v,1.52,.13,true,true)
 mesh(arch,new T.ConeGeometry(1.64,1.37,16),bronze,u,3.46,v)
 core(u,v,2.64,2.64,3.31,2.79,1.32)
 ring(arch,brass,u,4.35,v,.37,.08,false,true)
 flames.push({position:V(u,1.04,v),size:1.68})
 glow(scene,orange,u,1.22,v,7).material.opacity=.48
 }
 for(let i=0;i<28;i++){
 const a=i*TAU/28
 box(arch,brass,2.6*cos(a),.016,2.6*sin(a),i%7?.43:1.82,.028,.084).rotation.y=-a
 }
 ring(arch,brass,0,.025,0,2.88,.038,true,true)
 // A giant discarded crown. The broken circlet has two opposing openings.
 const x=-20.3,z=-14.42
 const crown=group(arch);crown.position.set(x,0,z)
 for(let k of [-1,1]){
 const a=k*pi/2
 for(const [r,w,y,h,c] of [[3.25,.3,.05,1.24,bronze],[3.19,.45,.12,.22,edge],[3.19,.45,1.14,.16,edge]]){
 const arc=new T.Shape()
 arc.absarc(0,0,r+w,a-1.13,a+1.13,false)
 arc.absarc(0,0,r,a+1.13,a-1.13,true);arc.closePath()
 mesh(crown,new T.ExtrudeGeometry(arc,{depth:h,curveSegments:18,bevelEnabled:false}),c,0,y,0).rotation.x=-pi/2
 }
 for(let i=-4;i<=4;i++){
 const b=a+i*.25,u=cos(b),v=sin(b),h=i%2?1.12:2.76-.21*Math.abs(i)
 const post=group(crown);post.position.set(3.4*u,0,3.4*v);post.rotation.y=pi/2-b
 mesh(post,new T.ConeGeometry(.58,h,5),bronze,0,1.21+h/2,0)
 mesh(post,new T.OctahedronGeometry(.23),i%2?edge:0x6d1728,0,.76,.22).scale.y=1.6
 core(x+3.4*u,z+3.4*v,.92,.92,1.3,0,.25)
 core(x+3.4*u,z+3.4*v,.58,.58,1.18+h*.76,1.3,.29)
 }
 }
 const paper=pitted(0xcead78)
 // An open illuminated book. Broken lines of gold leaf and rubrication.
 for(let k of [-1,1]){
 const g=slope(-19+k*2.26,10.65,4.52,6.1,k>0?.38:1.88,k>0?1.88:.38)
 // Layer the page block down to a flat leather cover.
 box(arch,0x4a1820,-19+2.33*k,.11,10.65,4.67,.21,6.36)
 for(let i=0;i<5;i++){
 const page=box(arch,i%2?0x896b50:0xb0916a,-19+2.26*k,.19+i*.135,10.65,4.55,.122,6.04)
 page.rotation.z=k*Math.atan((.16+i*.27)/4.52)
 }
 box(g,paper,0,-.14,0,4.8,.29,6.08)
 for(const i of [-1,1]){
 box(g,bronze,i*2.17,.019,0,.05,.02,5.54)
 box(g,bronze,0,.02,i*2.75,4.37,.022,.05)
 }
 for(let col of [-1,1])for(let i=0;i<19;i++){
 const w=1.16+.55*rnd()
 box(g,i%6?iron:0x741527,col*.98-.84+w/2,.022,-2.36+i*.26,w,.019,i%6?.062:.11)
 }
 }
 box(arch,0x771425,-19,.31,11,.28,.17,7.4)
 // Shattered iron blade rising to a brass crossguard.
 const blade=slope(19,-10.9,10,2.36,.1,3.34)
 solid(23.77,-10.9,2.38,4.9,2.51,0,dark)
 stone(trim,23.89,2.66,-10.9,2.31,.33,4.81,.53)
 box(blade,pitted(0xaaa5ad),0,-.17,0,10.55,.35,2.42)
 box(blade,iron,0,.015,0,10.55,.04,.47)
 for(let k of [-1,1]){
 box(blade,edge,0,.024,k*.27,10.48,.035,.066)
 box(blade,0xb5a99b,0,.005,k*1.14,10.55,.055,.16)
 }
 for(let k of [-1,1]){
 mesh(blade,new T.OctahedronGeometry(.48),bronze,5.12,0,2.65*k)
 for(let i=0;i<7;i++)box(blade,edge,-3.6+i*.94,.048,.52*k,.19,.04,.19).rotation.y=pi/4
 }
 box(blade,bronze,5.12,-.08,0,.55,.72,5.4)
 core(23.91,-10.9,.56,5.4,3.63,2.87)
 mesh(blade,new T.OctahedronGeometry(.55),0x69152b,5.12,.24,0)
 box(blade,iron,6.58,-.07,0,2.5,.54,.54)
 core(25.33,-10.9,2.34,.54,3.99,3.3)
 for(let i=0;i<8;i++)box(blade,bronze,5.6+i*.28,-.07,0,.068,.59,.59)
 mesh(blade,new T.OctahedronGeometry(.66),edge,8,-.07,0)
 // A broken gauntlet. Four jointed fingers curl into little archways.
 const palm=mesh(arch,new T.SphereGeometry(1,20,10),trim,21,1,12.92)
 palm.scale.set(2.42,1.13,2.81)
 core(21,12.92,4.58,5.24,1.87,0,2.25)
 for(let i=0;i<4;i++){
 const z=11.11+i*1.19,h=[2.8,3.6,3.25,2.52][i],end=26.1-Math.abs(i-1.5)*.51
 const path=new T.CatmullRomCurve3([V(22,1.27,z),V(23.55,h-.55,z),V(24.58,h,z),V(end,h-.77,z),V(end+.2,.33,z)])
 mesh(arch,new T.TubeGeometry(path,12,.46,10),trim)
 core(23,z,1.34,.9,h-.3,.94,.43)
 core(24.57,z,1.91,.89,h+.38,h-.55,.4)
 core(end,z,.91,.91,h-.32,0,.45)
 for(let j of [.32,.63]){
 const q=path.getPoint(j)
 const cuff=ring(arch,bronze,q.x,q.y,q.z,.47,.065,true,true)
 cuff.quaternion.setFromUnitVectors(V(0,0,1),path.getTangent(j))
 }
 }
 cable(V(21,.97,11.12),V(22.96,.46,9.13),.61,trim)
 const wrist=mesh(arch,new T.CylinderGeometry(1.51,1.44,2.35,24),trim,19.35,.91,12.92)
 wrist.rotation.z=pi/2
 core(19.35,12.92,2.31,2.84,2.25,0,.78)
 for(let x of [18.37,18.76]){const cuff=ring(arch,bronze,x,.91,12.92,1.66,.18,false,true);cuff.rotation.y=pi/2}
 // Loose rosary across the outer lane, with a low spill of wax at the waist.
 for(let i=0;i<12;i++){
 let a=i*.32,x=-26-3*sin(a),z=4+3*cos(a)
 ball(arch,i%4?oak:bronze,x,.39,z,.47)
 core(x,z,.9,.9,.79,0,.45)
 }
 for(let s of [-1,1])for(let i=0;i<8;i++){
 const x=s*(2+1.86*cos(i*.81)),z=s*(10+2*sin(i*.81))
 ball(arch,0x968064,x,.02,z,1).scale.set(.72+rnd(),.07,.74+rnd())
 }
 return
 }
 if(!arenaId.value){
 // Pew ends, votives and chalices flank the long nave.
 for(let s of [-1,1]){
 for(let k of [-1,1]){
 const x=16*s,z=21*k
 solid(x,z,7,1.7,1.05,0,oak,false)
 solid(x,z+k*.74,7,.28,2.36,1,oak,false)
 for(let j of [-1,1]){
 solid(x+3.36*j,z,.41,1.67,2.48,1,oak,false)
 spire(x+3.36*j,z,2.48,.31,.76)
 }
 box(arch,brass,x,2.32,z+k*.74,7.1,.11,.34)
 const cx=30.8*s,cz=15*k
 tube(arch,0xbaa47d,cx,5.74,cz,1.16,4.68)
 for(let i=0;i<14;i++){
 const a=i*2.4,l=.17+.83*rnd()**3
 ball(arch,0xbaa47d,cx+1.16*sin(a),8.08-l,cz+1.16*cos(a),.091).scale.y=l
 }
 tube(arch,black,cx,8.22,cz,.09,.32)
 core(cx,cz,2.32,2.32,8.08,3.4,1.16)
 flames.push({position:V(cx,8.67,cz),size:2})
 for(let j=0;j<4;j++)wheelLink(29*s,24.5-j*3.8,6*k,1.54,j%2*pi/2)
 }
 const x=s*14.85
 const profile=[[1.74,5.61],[1.86,5.96],[.53,6.47],[.35,8.42],[1.29,8.83],[2.11,10.02],[2.39,11.51],[2.22,11.51],[1.95,10.13],[1.1,9],[.01,8.96]]
 mesh(arch,new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),48),bronze,x,0,0)
 for(let [r,y] of [[1.81,5.97],[.73,7.57],[2.4,11.38]])ring(arch,edge,x,y,0,r,.102,true,true)
 for(let i=0;i<12;i++){
 const a=TAU*i/12
 mesh(arch,new T.OctahedronGeometry(.29),i%2?edge:0x671b27,x+2.23*sin(a),10.68,2.23*cos(a)).scale.y=1.67
 }
 core(x,0,1.1,1.1,8.81,5.6,.55)
 core(x,0,4.1,4.1,10.14,8.82,2.05)
 for(let i=0;i<16;i++)core(x+2.27*cos(i*pi/8),2.27*sin(i*pi/8),.9,.9,11.5,10.14,.4)
 }
 }else if(arenaId.value===1){
 for(let s of [-1,1]){
 for(let j=0;j<4;j++)wheelLink(18*s,24.83-4*j,-6*s,1.62,j%2*pi/2)
 const x=18*s,z=7*s
 for(let i=0;i<18;i++){
 const a=i*TAU/18
 if(i===4||i===5)continue
 const u=x+3.42*cos(a),v=z+3.42*sin(a)
 box(arch,bronze,u,.53,v,1.5,1.06,.92).rotation.y=-a
 core(u,v,1.08,1.08,1.06,0,.41)
 }
 ring(arch,iron,x,.52,z,2.91,.5,true,true)
 for(let j=0;j<6;j++)box(arch,brass,x,.4,z,5.65,.72,.42).rotation.y=j*pi/6
 tube(arch,bronze,x,.67,z,1.06,1.34);core(x,z,2,2,1.34,0,1)
 }
 }else{
 for(let s of [-1,1]){
 const waterJets=group()
 // Sarcophagi with recumbent effigies, a broken crossing and a tiered font.
 const x=16*s,z=6*s
 for(let [r,y] of [[2,4.74],[1.36,6.25],[.74,7.47]]){
 tube(arch,trim,x,y-.62,z,.36,1.24)
 mesh(arch,new T.CylinderGeometry(r,r*.47,.42,32),wall,x,y,z)
 ring(arch,0x76ffe2,x,y+.23,z,r,.04)
 core(x,z,2*r,2*r,y+.21,y-.25,r)
 core(x,z,.72,.72,y,y-1.31,.36)
 }
 for(let j=0;j<8;j++){
 const a=TAU*j/8
 const path=new T.QuadraticBezierCurve3(V(x,7.76,z),V(x+2.55*cos(a),9,z+2.55*sin(a)),V(x+4.27*cos(a),.08,z+4.27*sin(a)))
 mesh(waterJets,new T.TubeGeometry(path,12,.038,4),0x50989c)
 }
 batch(waterJets)
 for(let k of [-1,1]){
 const xx=21*s,zz=22.5*s+k*2.51
 solid(xx,zz,7,2.36,6.43,5,dark)
 ball(arch,trim,xx,6.6,zz,1).scale.set(1.94,.48,.65)
 ball(arch,trim,xx+2.08*s,6.7,zz,.48)
 }
 for(let j=0;j<4;j++){
 const xx=s*(13.8-2.43*j)
 solid(xx,14*s,2.42,2.33,13.43-j*.16,12.65-j*.16,trim,false)
 }
 for(let j=0;j<3;j++){const u=s*(30-j*6);tower(u,s*26,19+3*j,1.66);core(u,s*26,3.32,3.32,19+3*j,5,1.6)}
 }
 }
}
