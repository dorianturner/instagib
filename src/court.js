import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {V,pi,TAU,sin,cos,clamp,scene,cam,gl,group,mesh,mat,ring,ball,tube,glow,texture,blocks} from './world'
const arch=group(),cube=new T.BoxGeometry(),orange=0xffab48,black=0x1b1720,brass=0x996042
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
 Object.assign(s.uniforms,{muck:{value:muck},storm,clock,spark,source,glassLight:{value:stained.map}})
 s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wp=position;')
 s.fragmentShader='uniform sampler2D glassLight,muck;uniform vec4 spark,source;uniform float clock,storm;varying vec3 wp;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 p=abs(wp);
 vec3 l=p-vec3(10.,3.7,7.7),l2=p-vec3(4.4,2.,16.6);
 vec3 moon=p-vec3(0.,14.,30.);
 float bloom=12./(1.+dot(l,l))+6./(1.+dot(l2,l2));
 float ray=exp(-.035*(p.x-.24*p.z)*(p.x-.24*p.z));
 float window=120./(28.+dot(moon,moon));
 vec3 N=inverseTransformDirection(normal,viewMatrix);
 vec3 E=normalize(cameraPosition-wp);
 vec3 L=normalize(vec3(-.48,.83,.35));
 float gloss=pow(max(0.,dot(reflect(-L,N),E)),28.);
 vec2 pane=(wp.xz-vec2(3.,sign(wp.z)*17.)+wp.y*vec2(.37,.56))/vec2(17.,25.);
 float mask=1.-smoothstep(.38,.5,length(pane));
 vec3 pattern=texture2D(glassLight,pane+.5).rgb*mask;
 float flicker=.95+.065*sin(clock*8.+p.z)+.045*sin(clock*13.+p.x);
 bloom*=flicker;
 outgoingLight*=vec3(.44,.62,.99)*(.55+.45*smoothstep(0.,1.,p.y)+ray*.87)+vec3(.25,.66,1.)*window+vec3(1.,.32,.053)*bloom;
 outgoingLight+=vec3(.009,.027,.052)*ray+vec3(.005,.02,.032)*window;
 outgoingLight+=(1.-smoothstep(12.,21.,wp.y))*pattern*(.105+.32*diffuseColor.rgb)*(.18+.82*abs(N.y));
 outgoingLight+=vec3(.14,.32,.55)*gloss*(.28+ray)*diffuseColor.r;
 outgoingLight+=vec3(.036,.082,.15)*pow(1.-max(0.,dot(N,E)),4.)*max(0.,dot(N,L));
 float upper=smoothstep(9.,23.,wp.y);
 vec2 shaft=vec2(min(abs(p.x-10.),abs(p.x-26.)),abs(p.z-17.));
 float shade=.15+.61*window+2.6/(4.+dot(shaft,shaft));
 outgoingLight+=storm*upper*vec3(.12,.22,.395)*shade*(.64+.36*abs(N.z));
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
 vec3 a=spark.xyz-wp,b=source.xyz-wp;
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
 export let ash
function torch(x,y,z){
 tube(arch,black,x,y-.4,z,.105,.86);tube(arch,brass,x,y,z,.26,.2)
 flames.push({position:V(x,y+.29,z)})
 
}
function banner(x,z,y,ang=0){
 let g=group(arch);g.position.set(x,y,z);g.rotation.y=ang
 box(g,0x721728,0,0,0,1.36,4,.07)
 for(let k of [-1,1])box(g,brass,.58*k,0,.06,.048,4,.04)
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
function rose(x,y,z,r,ang){
 let g=group(arch);g.position.set(x,y,z);g.rotation.y=ang
 mesh(g,new T.CircleGeometry(r,80),stained)
 for(let f of [1.015,1.072,1.12])ring(g,f===1.072?brass:dark,0,0,0,r*f,r*.025,false,true)
 let a=glow(scene,0x67caff,x+.6*sin(ang),y,z+.6*cos(ang),r*3.7);a.material.opacity=.48
}
function vault(x,y,z,w,h,angle=0){
 let g=group(arch);g.position.set(x,y,z);g.rotation.y=angle
 for(let k of [-1,1]){
 let curve=new T.QuadraticBezierCurve3(V(k*w,0,0),V(k*w,h*.63,0),V(0,h,0))
 mesh(g,new T.TubeGeometry(curve,20,.34,8,false),trim)
 for(let sign of [-1,1])mesh(g,new T.TubeGeometry(curve,20,.075,6,false),brass,0,0,sign*.34)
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
 // Painted light pools on the worn flagstones.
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
 for(let k of [-1,1]){let m=mesh(scene,new T.CircleGeometry(7,48),reflection,0,.018,k*20);m.rotation.x=-pi/2;m.scale.y=1.54}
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
 let dust=new T.BufferGeometry(),coords=[]
 for(let i=0;i<820;i++)coords.push((rnd()-.5)*70,rnd()*25,(rnd()-.5)*60)
 dust.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 ash=new T.Points(dust,new T.PointsMaterial({color:0xffcd85,size:1.35,sizeAttenuation:false,opacity:.6,transparent:true,depthWrite:false}));ash.visible=false
 batch(arch,true);arch.name="masonry"
}
