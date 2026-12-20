// Bake the distressed metal relief once. The HUD only composites cached canvases.
const designs={
 'Headshot':['skull',1,'red'],'Midair':['wing',0,'blue'],'Longshot':['eye',2,'blue'],
 'Crotch Shot':['crack',0,'red'],'Dogfight':['bows',2,'red'],'Grounded':['broken',0,'blue'],
 'Point Blank':['helm',0,'red'],'Flickshot':['knife',1,'blue'],'Revenge':['snake',0,'green'],
 'Kingslayer':['crown',3,'red'],'Untouchable':['shield',2,'blue'],'Thread the Needle':['needle',2,'green'],
 'Hypersonic':['fast',1,'red'],'Quicksilver':['drop',1,'blue'],'Reversal':['swords',1,'green'],
 'Last Rites':['cross',2,'red'],'The Inquisitor':['skull',3,'green'],
 'Bloodlust':['fang',0,'red'],'Unholy':['halo',1,'green'],'Merciless':['axes',1,'red'],
 'Slaughter':['horn',2,'red'],'Apocalypse':['star',2,'red'],'Godlike':['eye',3,'green'],
 'Immortal':['angel',3,'blue'],'Perfect':['rose',3,'red']
}
const cache=new Map()
const metal=[
 ['#fff7d3','#ac9480','#534039','#ecbe90','#55362d'],
 ['#ffffff','#d5e7f3','#536176','#f0faff','#667785'],
 ['#fffbd2','#ffce61','#aa5b16','#ffe294','#87430c'],
 ['#ffffed','#ffd670','#944410','#fff9bd','#c0680a']
]
function forge([type,tier,hue]){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=192
 const c=canvas.getContext('2d')
 c.scale(1.5,1.5);c.translate(64,64)
 const tau=Math.PI*2,ink='#070609',cream='#f0daa7'
 const enamel={blue:'#23313b',red:'#511015',green:'#20332f'}[hue]
 function bevel(colors,x=0){
 const g=c.createLinearGradient(-16,-42,18+x,41)
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
 return g
 }
 const rim=bevel(metal[tier]),gold=bevel(metal[2]),silver=bevel(metal[1]),ivory=bevel(['#ffffea','#ffebbb','#b38556','#ffeac0'])
 function shape(d,f=rim,stroke=ink,w=1.2){
 const p=new Path2D(d)
 if(f){c.fillStyle=f;c.fill(p,'evenodd')}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
 }
 function disk(x,y,r,f,stroke=ink,w=1){
 c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=f;c.fill()
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
 }
 function radial(n,draw){
 for(let j=0;j<n;j++){c.save();c.rotate(tau*j/n);draw(j);c.restore()}
 }
 function mirror(draw){
 c.save();draw();c.scale(-1,1);draw();c.restore()
 }
 c.lineJoin='miter';c.miterLimit=3;c.lineCap='butt'
 // A blackened reliquary, studded collar and hooked iron finials.
 c.shadowColor='#000';c.shadowBlur=6;c.shadowOffsetY=3
 disk(0,0,44,ink);c.shadowBlur=c.shadowOffsetY=0
 const iron=bevel(['#dbc496','#51443a','#251d1b','#86715c','#181416'])
 const mount=tier>1?gold:iron
 radial(4,()=>{
 shape('M-12 -38L-19 -53L-7 -46L0 -63L7 -46L19 -53L12 -38Z',iron)
 shape('M0 -60L4 -44L0 -34L-4 -44Z',mount)
 shape('M0 -57V-40',null,cream,.8)
 })
 radial(8,()=>{
 c.rotate(tau/16)
 mirror(()=>{
 shape('M0 -40Q-4 -53 -14 -54L-10 -49L-9 -51L-4 -45L-4 -38Z',mount)
 })
 })
 disk(0,0,45,iron,ink,1)
 disk(0,0,42,ink,mount,1.2)
 disk(0,0,38,ink,iron,2)
 const glass=c.createRadialGradient(-6,-18,1,0,0,42)
 glass.addColorStop(0,enamel);glass.addColorStop(.84,'#0b090b');glass.addColorStop(1,ink)
 disk(0,0,36,glass,ink)
 radial(64,j=>{
 shape('M0 -44L1 -40',null,j%4?'#aa917b':'#120f0d',.85)
 if(j%8===0)disk(0,-40,1.7,mount,ink,.6)
 if(j%2===0)shape('M0 -36L1 -16',null,'#f0d38b20',.7)
 })
 c.save()
 function sword(angle){
 c.save();c.rotate(angle)
 shape('M-3 33V19H-11L-12 13H-4V-20L0 -36L4 -20V13H12L11 19H3V33Z',silver)
 shape('M0 -31V12H3V-20Z','#637185',null)
 shape('M-13 12L0 14L13 12L10 20L0 17L-10 20Z',gold)
 c.restore()
 }
 function wing(){
 shape('M0 21 Q-20 25 -35 1L-23 5Q-42 -6 -45 -19L-28 -12L-43 -33Q-26 -25 -9 -23Q4 -19 0 21Z',ivory)
 shape('M-5 14L-22 5L-8 8L-32 -11L-12 -3L-30 -21L-4 -9Z','#69462e',null)
 }
 function skull(){
 shape('M-12 30L-16 17L-15 12L-24 7L-20 0C-32 -43 29 -44 21 -4L24 6L14 12L13 22L8 31Z',ivory)
 mirror(()=>{
 shape('M-20 -8L-14 -12L-3 -7L-5 3L-15 5L-20 0Z',ink,null)
 shape('M-20 3L-10 8L-15 14L-10 19L-13 25Z','#352316',null)
 shape('M-18 -14L-8 -26L-15 -12L-2 -7Z',cream,null)
 shape('M-20 -13L-17 -22L-11 -23M-7 10L-11 19M-15 15L-7 24',null,'#69422b',1)
 for(let j=0;j<4;j++)shape('M-'+(1+j*3)+' 16l1 12',null,ink,1.3)
 })
 shape('M0 -2L-6 13L0 10L4 14Z M-11 19L0 17L11 19L0 21Z',ink,null)
 shape('M-3 -31L-9 -22L-4 -23L-6 -12',null,ink,1.4)
 }
 switch(type){
 case 'horn':case 'skull':
 if(type==='horn')mirror(()=>shape('M-9 -12Q-42 -7 -37 -38Q-33 -24 -12 -27Z',gold))
 else {c.save();c.rotate(.77);shape('M-3 47V-32H-9L0 -53L9 -32H3V47Z',gold);c.restore()}
 skull()
 if(type==='skull')shape('M-4 -14L6 -22L4 -13L11 -15L0 -6Z','#ae0922',ink,1)
 break
 case 'wing':case 'angel':
 mirror(wing);shape('M0 -31L10 -6L0 34L-10 -6Z',gold)
 shape('M0 -26L7 -6L0 25Z',cream,null)
 if(type==='angel'){disk(0,-23,12,gold);disk(0,-23,8,ink);disk(0,-23,4,cream)}
 break
 case 'eye':
 radial(8,()=>shape('M-3 -22L0 -37L3 -22Z',gold))
 shape('M-35 0Q0 -37 35 0Q0 37 -35 0Z',ivory)
 disk(0,0,14,enamel,ink,3);disk(0,0,7,ink);disk(-4,-5,3,cream,null)
 shape('M0 -28V-11 M0 11V28 M-36 0H-18 M18 0H36',null,gold,3)
 break
 case 'crack':
 shape('M-34 -22L0 -15L34 -22L24 4L9 30H-9L-24 4Z',silver)
 shape('M-32 -16L0 -8L32 -16 M-18 2L-6 21H7L17 2',null,ink,3)
 shape('M7 -24L-10 1L0 -1L-5 32L12 -6L3 -5Z','#ff3920')
 break
 case 'swords':case 'bows':case 'axes':
 mirror(()=>{
 c.save();c.rotate(.77)
 if(type==='swords')sword(0)
 else{
 shape('M-3 -35H3V35H-3Z',ivory)
 if(type==='axes')shape('M-19 -33Q0 -24 19 -33Q24 -21 16 -8Q0 -18 -16 -8Z',silver)
 else{
 shape('M-24 -6L0 20L24 -6',null,cream,2)
 shape('M-26 -4Q0 -39 26 -4L21 -5Q0 -23 -21 -5Z',gold)
 }
 }
 c.restore()
 })
 disk(0,0,5,enamel,gold,2);break
 case 'broken':
 c.rotate(-.5);c.translate(21,4);wing()
 shape('M-34 9L-16 -9L-16 -2L5 -18L-12 3L-14 -2Z',enamel);break
 case 'helm':
 shape('M-23 15V-10Q-20 -30 0 -31Q23 -30 23 -9V15L0 32Z',silver)
 shape('M-23 -12L0 -6L23 -12V-2L4 3V27L-4 27V3L-23 -2Z',ink)
 shape('M6 -30L-4 -17L6 -16L-3 -4',null,enamel,4);break
 case 'knife':
 shape('M-31 23Q15 12 24 -33Q38 15 -22 30Z',silver)
 shape('M-28 6L-6 33 M-21 20L-33 33',null,gold,7);break
 case 'snake':
 shape('M12 -22C-24 -44 -46 7 -16 26C7 42 31 24 31 3L39 5L26 -22L10 5L18 3C14 26 -18 22 -17 0Q-16 -20 12 -22Z',gold)
 disk(25,-4,3,enamel);break
 case 'crown':
 shape('M-27 19L-34 -21L-14 -6L0 -32L14 -6L34 -21L27 19Z',gold)
 shape('M-24 23H24',null,gold,6)
 shape('M9 -27L-9 6L1 3L-8 30L15 -4L4 -3Z',ink);break
 case 'shield':
 shape('M0 -34L26 -23Q31 14 0 34Q-31 14 -26 -23Z',gold)
 shape('M0 -25L19 -18Q22 11 0 26Q-22 11 -19 -18Z',silver)
 shape('M0 -24L5 -5L18 0L5 5L0 21L-5 5L-18 0L-5 -5Z',enamel);break
 case 'needle':
 disk(0,0,21,gold);disk(0,0,14,ink);sword(.76);break
 case 'fast':
 case 'star':
 case 'rose':
 if(type==='rose'){
 radial(10,()=>shape('M0 -34Q-17 -23 0 -5Q17 -23 0 -34Z',enamel,gold,2.5))
 disk(0,0,8,cream,gold,2)
 }else if(type==='star'){
 radial(4,()=>shape('M0 -40L11 -10L0 2L-11 -10Z',gold))
 disk(0,0,10,enamel);disk(0,0,5,cream)
 }else shape('M-33 25L-4 -3L-24 0L9 -20L-6 -22L32 -30L12 9L11 -5L-8 22L-6 8Z',gold)
 break
 case 'fang':
 mirror(()=>shape('M-27 -23L-8 -15L-14 19Q-29 7 -27 -23Z',ivory))
 shape('M0 -2Q-19 24 0 29Q19 24 0 -2Z','#df1535');break
 case 'halo':
 disk(0,0,26,silver);disk(0,0,20,ink)
 shape('M-5 -31H5V2H17V11H5V30H-5V11H-17V2H-5Z',gold);break
 case 'drop':
 shape('M0 -35C-4 -16 -22 -6 -22 9C-21 38 21 38 22 9C22 -6 4 -16 0 -35Z',silver)
 shape('M-5 -6Q-29 19 -4 22Q-14 15 -5 -6Z',cream,null);break
 case 'cross':sword(Math.PI);disk(0,-16,5,enamel);break
 }
 c.restore()
 if(tier===3)radial(4,()=>shape('M0 -63L3 -50L0 -42L-3 -50Z',gold))
 // Bake directional highlights from the relief before the first match.
 let seed=type.charCodeAt(0)+tier*241
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 c.globalCompositeOperation='source-atop'
 for(let j=0;j<170;j++){
 c.save();c.translate(rand()*106-53,rand()*106-53);c.rotate(rand()*3)
 c.fillStyle=j%4?'#150d0977':'#f6dbad88'
 c.fillRect(0,0,.21+rand()*.72,rand()*13)
 c.restore()
 }
 const px=c.getImageData(0,0,192,192),data=px.data,relief=new Uint8Array(192*192)
 for(let j=0;j<relief.length;j++)relief[j]=(data[j*4]+data[j*4+1])>>1
 for(let j=193;j<relief.length-193;j++){
 const i=j*4
 if(!data[i+3])continue
 const x=j%192-96,y=(j/192|0)-96
 const light=(relief[j+193]-relief[j-193])*.53
 const pit=rand()<.044?.21:1
 const grit=(.84+rand()*.34+.074*Math.sin(x*.45+y*.37))*pit
 const tone=relief[j],rust=tier>=2?.46:.24
 const stain=data[i]>data[i+1]*1.7
 for(let k=0;k<3;k++){
 const metal=tone*(1.1-k*rust*.44)
 data[i+k]=((stain?data[i+k]*.62:metal)*grit+light)*(x*x+y*y>3100?.86:1)
 }
 }
 c.putImageData(px,0,0)
 return canvas
}
export function icon(name){
 if(!cache.has(name))cache.set(name,forge(designs[name]))
 return cache.get(name)
}
export function primeIcons(){for(const name of Object.keys(designs))icon(name)}

// A single arrival lane. Each medal gets a solo beat at the centre
// before it moves left and gives the next one the spotlight.
const queue=[],visible=[]
let next=0
export function resetMedals(){queue.length=visible.length=0;next=0}
export function enqueue(names,now){
 if(!queue.length)next=Math.max(next,now+.085)
 names.forEach((name,index)=>queue.push({name,index}))
}
export function paintMedals(c,now,width,height,announce){
 if(queue.length&&now>=next){
 const item=queue.shift()
 item.at=now;visible.unshift(item)
 announce(item.name,item.index)
 next=now+.44
 }
 while(visible.length&&now-visible.at(-1).at>1.55)visible.pop()
 if(!visible.length)return
 const size=Math.min(99,height*.105,width*.084)
 const y=-height/2+Math.max(60,height*.082)+size*.5
 const progress=Math.min(1,(now-visible[0].at)/.28)
 const slide=(1-progress)**3
 c.save();c.imageSmoothingQuality="high";c.translate(0,y)
 for(let i=visible.length-1;i>=0;i--){
 const {name,at}=visible[i],t=now-at
 const offset=i-slide
 const f=Math.min(1,Math.max(0,offset))
 const s=size*(1-.25*f)
 c.save()
 c.translate(-offset*size*.92,0)
 c.globalAlpha=Math.min(1,t*10,(1.55-t)*3.2)*(1-.2*i)
 c.rotate(.18*slide)
 c.drawImage(icon(name),-s/2,-s/2,s,s)
 if(!i){
 c.globalAlpha*=1-slide
 c.font=Math.max(15,Math.min(21,size*.25))+'px BoltDigits,Georgia'
 c.lineWidth=3;c.strokeStyle='#090508';c.fillStyle='#e6ceaa'
 c.strokeText(name,0,size*.5+15);c.fillText(name,0,size*.5+15)
 }
 c.restore()
 }
 c.restore()
}
export function recap(counts,container){
 container.replaceChildren()
 let i=0
 for(const [name,total] of counts){
 const item=document.createElement('span'),art=document.createElement('canvas')
 item.style.setProperty('--delay',Math.min(i++*58,650)+'ms')
 item.title=name+' × '+total;item.setAttribute('aria-label',item.title)
 art.width=art.height=128;const ctx=art.getContext("2d");ctx.imageSmoothingQuality="high";ctx.drawImage(icon(name),0,0,128,128)
 const n=document.createElement('b');n.textContent=total
 item.append(art,n);container.append(item)
 }
}
