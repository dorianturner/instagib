import * as T from 'three'
import {arenaId,V,scene,texture,mesh,TAU,cos,sin,pi} from './world'
import {storm} from './court'
const t={value:0}, pulse={value:-5}, origin={value:V()},burst={value:-5}
const shot={value:-5},start={value:V()},end={value:V()},death={value:-5},ash={value:V()}
const local=V(1/1.4,1/1.6,1/1.4)
export function disturb(a,b,time){start.value.copy(a).multiply(local);end.value.copy(b).multiply(local);shot.value=time}
export function remnant(p,time){ash.value.copy(p).multiply(local);death.value=time}
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
export function launch(p,time){origin.value.copy(p).multiply(local);burst.value=time}
export function ignite(time){pulse.value=time}
const layers=[]
export function update(time,low=false){
 t.value=time
 const layer=layers[arenaId.value]
 if(!layer)return
 // Reserve the expensive close-up mist and thin shafts for stable frames.
 layer.fog.visible=!low
 layer.rays.visible=!low
}
export function atmosphere(flames){
 const points=[],data=[],smoke=[]
 function add(x,y,z,kind,size){points.push(x,y,z);data.push(kind,size,Math.random(),Math.random())}
 function fire(x,y,z,s){
 smoke.push([x,y+s*.78,z,s]);add(x,y+.38*s,z,0,s)
 for(let i=0;i<(s<.4?9:27);i++)add(x,y,z,1,s)
 for(let i=0;i<(s<.4?4:17);i++)add(x,y,z,2,s)
 }
 for(let f of flames){let p=f.position;fire(p.x,p.y-.25,p.z,f.size||1)}
 if(!arenaId.value)for(let k of [-1,1]){
 for(let j of [-1,1]){
 fire(k*11,6.5,j*26,1.35)
 fire(k*23,5.6,j*2.32,.84)
 fire(k*10,12.15,j*6.65,.75)
 }
 for(let i=0;i<12;i++)if(i%4!==1)fire(2.5*sin(i*TAU/12),19.55,k*18+2.5*cos(i*TAU/12),.28)
 }
 for(let i=0;i<915;i++)add(Math.random()*70-35,Math.random()*24,Math.random()*60-30,3,1)
 for(let i=0;i<235;i++)add(0,0,0,4,1)
 for(let i=0;i<170;i++)add(0,0,0,5,1)
 // Rain, drops and ash share the existing flame draw.
 if(arenaId.value===2){
 for(let i=0;i<950;i++)add(Math.random()*59-29.5,Math.random()*24,Math.random()*44-22,6,1)
 for(const k of [-1,1])for(let i=0;i<24;i++){
 const a=i*TAU/24,r=4+.15*(i%9)
 add(k*16+r*cos(a),.065,k*6+r*sin(a),7,1)
 }
 }else for(let i=0;i<124;i++){
 const a=i*TAU/124,r=arenaId.value?6.8:8+Math.random()*14
 add(r*cos(a),arenaId.value?.8:22,r*sin(a),arenaId.value?8:9,1)
 }
 for(let i=0;i<46;i++)add(0,0,0,10,1)
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));geo.instanceCount=points.length/3
 geo.setAttribute('startPos',new T.InstancedBufferAttribute(new Float32Array(points),3))
 geo.setAttribute('params',new T.InstancedBufferAttribute(new Float32Array(data),4))
 let field=new T.Mesh(geo,new T.ShaderMaterial({...additive,uniforms:{t,pulse,origin,burst,start,end,shot,death,ash,storm},vertexShader:`
 uniform float t,pulse,burst,shot,death,storm;uniform vec3 start,end,ash;
 uniform vec3 origin;
 attribute vec4 params;attribute vec3 startPos;varying vec2 coord;
 varying vec4 color;
 void main(){
 vec3 p=startPos;coord=position.xy;float kind=params.x,s=params.y,a=params.z,b=params.w,angle=a*6.28318;
 float u=fract(t*(1.25+b*.65)+a),size=.1;
 vec3 hot=vec3(1.,.24,.026);
 if(kind<.5){
 size=3.15*s;color=vec4(hot,.27+.048*sin(t*18.+a*32.));
 }else if(kind<1.5){
 p.xz+=s*(vec2(cos(b*85.),sin(b*85.))*.185*(1.-u)+vec2(.13*sin(t*7.+u*6.+p.x),.04*cos(t*5.+u*9.))*u);
 p.y+=s*u*(.79+.53*b);
 color=vec4(mix(vec3(1.,.78,.25),vec3(1.,.072,.003),u),1.35*(1.-u));
 size=s*(.36-.24*u);
 }else if(kind<2.5){
 u=fract(t*(.39+b*.31)+a);p.y+=u*3.5*s;
 p.xz+=s*u*vec2(.75*sin(37.*b+u*4.),.65*cos(b*66.+u*3.));
 color=vec4(1.,.39,.06,1.-u);size=.045*s;
 }else if(kind<3.5){
 p.y=mod(p.y+t*(.23+a*.6),24.);
 p.xz+=vec2(sin(t*.72+b*70.),cos(t*.43+a*90.))*1.7;
 vec3 delta=p-origin;
 float wake=clamp((t-burst)*.92,0.,1.);
 float drag=(1.-smoothstep(.1,6.,length(delta)))*sin(wake*3.14159);
 p+=drag*vec3(delta.x,2.3,delta.z);
 float age=t-shot;
 if(age>=0.&&age<.84){
 vec3 path=end-start;
 vec3 offset=p-start-path*clamp(dot(p-start,path)/max(.001,dot(path,path)),0.,1.);
 float wake=(1.-smoothstep(0.,3.,length(offset)))*sin(age*3.74);
 p+=wake*offset*1.45;
 }
 color=vec4(mix(vec3(.34,.7,1.),vec3(1.,.41,.115),step(.46,a)),.2+.43*abs(sin(t*1.6+b*38.)));size=.078;
 }else if(kind<4.5){
 u=clamp((t-burst)*1.65,0.,1.);
 p=origin+vec3(sin(angle),0.,cos(angle))*(.35+u*(1.+5.*b));p.y+=u*(6.*fract(a*82.)-3.2*u);
 color=vec4(1.,.48,.1,1.-u);size=.11;
 }else if(kind<5.5){
 u=fract(t*.3+b);float r=4.3+2.2*fract(a*92.);
 p=vec3(r*sin(angle+t*.14),u*(.8+max(0.,1.-(t-pulse))*3.),r*cos(angle+t*.14));
 color=vec4(.24,.79,1.,sin(u*3.14159)*.64);size=.082;
 }
 if(kind>5.5&&kind<6.5){
 p.y=mod(p.y-t*(12.+a*4.),24.);
 p.x+=.13*p.y;
 color=vec4(.45,.75,.91,.29*smoothstep(4.,8.,abs(p.x)));size=.28;
 }else if(kind>6.5&&kind<7.5){
 u=fract(.63*t+a);
 if(u<.55){p.y+=9.*(1.-u/.55);size=.12;color=vec4(.6,.93,1.,.8);}
 else{
 float f=(u-.55)/.45;
 vec3 pos=p+vec3(coord.x,0.,coord.y)*(.08+.78*f);
 color=vec4(.53,.87,1.,(1.-f)*.55);
 color.r=-1.;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
 return;
 }
 }else if(kind>7.5&&kind<8.5){
 u=fract(t*(.52+b*.37)+a);
 p.y+=u*(1.2+storm*4.);p.xz*=1.+u*.23;
 size=.09;color=vec4(1.,.27,.04,(1.-u)*(.31+storm));
 }else if(kind>8.5&&kind<9.5){
 u=fract(t*.16+a);p.y-=24.*u*u;
 size=.058;color=vec4(.76,.67,.55,.55*sin(3.14159*u));
 }else if(kind>9.5){
 u=clamp(t-death,0.,1.);
 p=ash+vec3(sin(angle)*u,1.8*u,cos(angle)*u)*b;
 size=.074;color=vec4(1.,.18,.12,(1.-u)*1.3);
 }
 if(kind<2.5){
 vec3 dist=p-origin;
 float gust=sin(3.14159*clamp((t-burst)*1.85,0.,1.))*(1.-smoothstep(.5,6.2,length(dist)));
 p.xz+=dist.xz*gust*min(1.,max(0.,p.y-startPos.y))*.43;
 size*=1.-.32*gust;
 }
 vec4 q=modelViewMatrix*vec4(p,1.);
 color.a*=smoothstep(.5,3.,-q.z);
 float span=clamp(size,.004*(-q.z),(kind<.5?.34:.058)*max(.1,-q.z));
 if(kind>5.5&&kind<7.5)q.xy+=vec2(coord.x*.09+coord.y*.1,coord.y)*size;
 else q.xy+=coord*span;
 gl_Position=projectionMatrix*q;
 if(color.a<.002||q.z>=0.)gl_Position=vec4(2.,2.,2.,1.);
 
 }`,fragmentShader:`varying vec4 color;varying vec2 coord;void main(){vec2 v=coord;vec3 rgb=color.rgb;if(rgb.r<0.){rgb.r=.53;v=vec2((length(v)-.42)*8.,0.);}float f=max(0.,1.-dot(v,v)*4.);gl_FragColor=vec4(rgb,color.a*f*f*f);}`}))
 field.frustumCulled=false;scene.add(field)
 const seal=texture(1024,c=>{
 c.translate(512,512);c.strokeStyle='#fff';c.lineWidth=3
 for(let r of [136,145,269,286,435,455,460]){c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()}
 for(let i=0;i<32;i++){
 c.rotate(TAU/32);c.beginPath()
 c.moveTo(0,302);c.lineTo(19,352);c.lineTo(0,420);c.lineTo(-19,352);c.closePath();c.stroke()
 c.beginPath();c.moveTo(-9,339);c.lineTo(9,382);c.moveTo(0,326);c.lineTo(0,398);c.stroke()
 if(i%4===0){c.beginPath();c.moveTo(-101,86);c.lineTo(0,261);c.lineTo(101,86);c.stroke()}
 }
 })
 const disc=mesh(scene,new T.PlaneGeometry(15.6,15.6),new T.ShaderMaterial({...additive,uniforms:{t,pulse,seal:{value:seal}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec2 v;uniform sampler2D seal;uniform float t,pulse;
 void main(){vec2 q=v-.5;float r=length(q),a=t*.085*(r>.28?1.:-1.);float k=texture2D(seal,mat2(cos(a),sin(a),-sin(a),cos(a))*q+.5).a;
 float flash=max(0.,1.-(t-pulse)*.68);
 float ripple=max(0.,1.-abs(r-(t-pulse)*.68)*40.);
 gl_FragColor=vec4(mix(vec3(.13,.72,1.),vec3(1.,.27,.04),flash),k*(.43+.165*sin(t*2.+r*24.)+flash)+ripple*.76);
 }`}),0,.049,0)
 disc.rotation.x=-pi/2;disc.visible=!arenaId.value
 if(!arenaId.value)for(let j of [-1,1])for(let i=1;i<12;i+=4)
 smoke.push([2.5*sin(i*TAU/12),19.6,j*18+2.5*cos(i*TAU/12),.42])
 layers[arenaId.value]={fog:haze(smoke),rays:shafts()}
}

// Tileable density field shared by all plumes. No per-frame canvas work.
function noise(){
 const n=128,bytes=new Uint8Array(n*n)
 for(let i=0;i<bytes.length;i++)bytes[i]=Math.random()*256
 let m=new T.DataTexture(bytes,n,n,T.RedFormat)
 m.wrapS=m.wrapT=T.RepeatWrapping;m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipMapLinearFilter
 m.generateMipmaps=true;m.needsUpdate=true;return m
}
function haze(smoke){
 const centers=[],specs=[]
 function add(x,y,z,w,h,opacity,kind){
 centers.push(x,y,z);specs.push(w,h,opacity,kind)
 }
 for(let k of [-1,1])for(let j of [-1,1]){
 // Only the lowest bank crosses a walking route.
 for(let [x,z] of [[7.4,6.9],[11.8,10.4],[18.8,13],[13.6,16],[25,8.1],[27,25],[6.7,19.1],[10,25],[29,4],[3.7,14.8],[4.5,10.9],[12.3,4.6]]){
 add(k*x,.24,z*j,8.4,.94,.42,0)
 add(k*x+.7,.14,z*j-.52,5.8,.55,.44,0)
 }
 add(k*25,21,j*21,21,6,.14,0)
 add(k*9,23,j*25,19,6,.15,0)
 }
 if(!arenaId.value)for(let k of [-1,1])for(let j of [-1,1])smoke.push([k*5.685,2.02,j*16.67,.56])
 for(let [x,y,z,s] of smoke)add(x,y+1.55*s,z,1.9*s,3.6*s,.46,1)
 for(let j=0;j<6;j++)add(0,0,0,1.36,1.78,.9,2+j*.08)
 if(arenaId.value===1)for(let j=0;j<8;j++)add(7*sin(j*pi/4),2,7*cos(j*pi/4),2,4,.34,1.5)
 const geom=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 geom.instanceCount=centers.length/3
 geom.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(centers),3))
 geom.setAttribute('spec',new T.InstancedBufferAttribute(new Float32Array(specs),4))
 const m=mesh(scene,geom,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t,origin,burst,death,ash,f:{value:noise()},storm},
 vertexShader:`
 attribute vec3 anchor;attribute vec4 spec;uniform float t,burst,storm,death;uniform vec3 origin,ash;
 varying vec2 v;varying vec4 tint;varying float kind,phase;
 void main(){
 v=uv;kind=spec.w;phase=dot(anchor,vec3(.63,1.3,.38));
 vec3 p=anchor;float alpha=spec.z;
 if(kind>1.9){
 float f=clamp((t-death)*.81,0.,1.);
 phase=kind*74.;
 p=ash+vec3(sin(phase)*f,.22+f*(1.4+cos(phase)),cos(phase)*f);
 alpha*=smoothstep(0.,.12,f)*(1.-f);
 }else if(kind>1.4)alpha*=storm;

 if(kind<.5){
 p.x+=.91*sin(t*.51+phase);
 vec3 d=p-origin;float elapsed=clamp((t-burst)*.81,0.,1.);
 float gust=(1.-smoothstep(1.,6.,length(d)))*sin(elapsed*3.14159);
 p.xz+=d.xz*gust*.83;alpha*=1.-gust*.94;
 }
 vec4 q=modelViewMatrix*vec4(p,1.);
 q.xy+=position.xy*spec.xy;
 alpha*=smoothstep(1.8,6.,-q.z);
 vec3 c=mix(vec3(.52,.68,.83),vec3(.60,.57,.56),kind);
 if(kind>1.9)c=vec3(.071,.026,.047);else if(p.y>18.)c+=storm*.18;
 tint=vec4(c,alpha);gl_Position=projectionMatrix*q;
 if(alpha<.002)gl_Position=vec4(2.,2.,2.,1.);
 }`,fragmentShader:`
 uniform float t;uniform sampler2D f;varying vec2 v;varying float kind,phase;varying vec4 tint;
 void main(){
 vec2 q=v*2.-1.;
 vec2 uv=v*vec2(.058,.037)+phase+vec2(-.008*t,-.004*t);
 if(kind>.5){
 uv=v*vec2(.029,.072)+phase-vec2(0.,.019*t);
 q.x+=v.y*(.36*sin(8.*v.y-1.9*t+phase)+.26*sin(13.*v.y-1.1*t));
 q.x*=2.7-1.68*v.y;
 }
 float n=texture2D(f,uv).r*.63+texture2D(f,uv*2.9+vec2(t*.013,0.)).r*.37;
 float mask=max(0.,1.-dot(q,q));
 gl_FragColor=vec4(tint.rgb,tint.a*mask*mask*smoothstep(.15,.79,n));
 }`}))
 m.frustumCulled=false
 return m
}

// View-facing slices along the window beams keep the volume visible from the galleries.
function shafts(){
 const starts=[],ends=[],props=[]
 function shaft(a,b,w,opacity,hue){
 starts.push(...a);ends.push(...b);props.push(w,opacity,hue)
 }
 for(let s of [-1,1]){
 if(arenaId.value===3){
 for(let i=-2;i<=2;i++)shaft([s*15+i*1.7,31,s*16],[s*10+i,0,-s*7],2.1,.12,0)
 continue
 }
 if(arenaId.value===2){
 for(let i=-2;i<=2;i++)shaft([s*17+i,24,s*24],[s*13+i,0,s*2],2.8,.19,0)
 continue
 }
 if(arenaId.value===1){
 for(let i=-2;i<=2;i++)shaft([s*6+i,26,s*9],[s*14+i,0,s*16],2.1,.14,1)
 continue
 }
 for(let j=-2;j<=2;j++){
 let x=j*2.1
 shaft([x,16+cos(j)*3,s*30.6],[x+5,-1,s*6],1.56,.154,j%2)
 shaft([x+.52,16+cos(j)*3,s*30.6],[x+5.52,-1,s*6],.24,.129,0)
 }
 for(let j=-1;j<=1;j++)shaft([s*35.7,17,j*2.1],[s*11,2,j*2.1-5],2.1,.13,0)
 }
 const geom=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1,1,8))
 geom.instanceCount=starts.length/3
 for(let [name,values] of [['base',starts],['endPos',ends],['props',props]])geom.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(values),3))
 const m=mesh(scene,geom,new T.ShaderMaterial({...additive,side:T.DoubleSide,uniforms:{storm,t},
 vertexShader:`
 attribute vec3 base,endPos,props;
 uniform float t,storm;varying vec2 v;varying vec4 tint;
 void main(){
 v=uv;vec3 axis=normalize(endPos-base);
 vec3 across=cross(axis,normalize(cameraPosition/vec3(1.4,1.6,1.4)-base));
 float angle=length(across);
 vec3 p=mix(base,endPos,v.y)+across/max(.01,angle)*position.x*props.x*(1.4+v.y*2.);
 vec4 q=modelViewMatrix*vec4(p,1.);
 float fade=smoothstep(2.,8.,-q.z)*smoothstep(.025,.24,angle);
 vec3 light=mix(vec3(.34,.64,1.),vec3(.68,.52,.87),abs(props.z));
 tint=vec4(light,props.y*fade*(1.+.11*sin(t*.57+base.x)+storm*.56));
 gl_Position=projectionMatrix*q;
 }`,fragmentShader:`
 varying vec2 v;varying vec4 tint;
 void main(){
 float r=4.*v.x*(1.-v.x);
 float fall=smoothstep(0.,.14,v.y)*(1.-smoothstep(.21,1.,v.y));
 gl_FragColor=vec4(tint.rgb,tint.a*r*r*r*fall);
 }`}))
 m.frustumCulled=false
 return m
}
