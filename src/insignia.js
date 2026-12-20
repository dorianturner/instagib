// Draw the enamel and relief once. The HUD only composites cached canvases.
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
 const tau=Math.PI*2,ink='#150d12',cream='#ffffdf'
 const enamel={blue:'#2667a3',red:'#b11428',green:'#008673'}[hue]
 function bevel(colors,x=0){
 const g=c.createLinearGradient(-16,-42,18+x,41)
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s))
 return g
 }
 const rim=bevel(metal[tier]),gold=bevel(metal[2]),silver=bevel(metal[1]),ivory=bevel(['#ffffea','#ffebbb','#b38556','#ffeac0'])
 function shape(d,f=rim,stroke=ink,w=2){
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
 c.lineJoin='round';c.lineCap='round'
 c.shadowColor='#090308d9';c.shadowBlur=7;c.shadowOffsetY=4
 disk(0,0,47,ink);c.shadowBlur=c.shadowOffsetY=0
 // Spear points, sculpted rim, inset enamel and gold rivets.
 radial(tier===3?12:8,j=>{
 const h=j%2?49:56+tier
 shape('M-12 -39 L0 -'+h+' L12 -39Z',rim)
 shape('M0 -'+(h-3)+' L0 -40 L8 -40Z','#3f17078c',null)
 })
 disk(0,0,46,rim,ink,2)
 disk(0,0,42,ink,cream,.8);disk(0,0,40,rim)
 const glass=c.createRadialGradient(-6,-18,1,0,0,42)
 glass.addColorStop(0,enamel);glass.addColorStop(.78,'#190e1c');glass.addColorStop(1,ink)
 disk(0,0,37,glass,ink,2)
 radial(32,j=>{
 shape('M0 -36 L2 -18 L-1 -12Z',j%2?'#ffd8a217':'#0002',null)
 if(j%2===0)disk(0,-43.4,1.35,cream,ink,.7)
 })
 radial(4,()=>shape('M0 -54 L5 -46 L0 -41 L-5 -46Z',enamel,cream,.9))
 const face=tier>=2?gold:silver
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
 shape('M-12 28L-14 16L-22 11L-20 3C-36 -40 36 -40 20 3L22 11L14 16L12 28Z',ivory)
 mirror(()=>{
 shape('M-19 -7L-3 -2Q-3 10 -15 6Z',ink,null)
 shape('M-8 18V27 M-3 19V28',null,ink,2)
 shape('M-20 -11Q-18 -24 -4 -23',null,cream,2)
 })
 shape('M0 4L-4 13H4Z',ink,null)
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
 if(tier===3)radial(4,()=>shape('M0 -63L3 -50L0 -42L-3 -50Z',gold))
 return canvas
}
export function icon(name){
 if(!cache.has(name))cache.set(name,forge(designs[name]))
 return cache.get(name)
}
export function primeIcons(){for(const name of Object.keys(designs))icon(name)}

export function paintMedals(c,list,elapsed,width,height){
 if(!list.length||elapsed<0)return
 const size=Math.min(96,height*.109,width/(list.length+.9))
 const gap=size*.89,center=Math.floor(list.length/2)
 const origin=(center-(list.length-1)/2)*gap
 c.save()
 c.translate(0,-height*.27)
 c.globalAlpha=Math.min(1,Math.max(0,(1.56-elapsed)*4))
 for(let i=list.length-1;i>=0;i--){
 const t=elapsed-.075*i
 if(t<0)continue
 const slot=i%2?-(i+1)/2:i/2
 const s=size*(i?.83:1.08)*(1+Math.exp(-t*16)*.35*Math.cos(34*t))
 c.save()
 c.translate(origin+gap*slot,-s*.26*Math.exp(-t*22))
 c.rotate(Math.exp(-t*19)*(slot<0?-.45:.45))
 c.scale(1-.7*Math.exp(-t*25),1)
 c.drawImage(icon(list[i]),-s/2,-s/2,s,s)
 if(t<.36){
 const f=t/.36
 c.globalAlpha*=1-f
 c.fillStyle='#ffe7a1'
 for(let k=0;k<8;k++){
 const a=k*Math.PI/4+.2
 c.fillRect(Math.cos(a)*s*(.42+.28*f),Math.sin(a)*s*(.42+.28*f),2,2)
 }
 c.translate((f*2-1)*s*.38,-s*.26)
 c.scale(1-f,1-f)
 c.beginPath();c.moveTo(0,-11);c.lineTo(2,-2);c.lineTo(11,0);c.lineTo(2,2);c.lineTo(0,11);c.lineTo(-2,2);c.lineTo(-11,0);c.lineTo(-2,-2);c.fill()
 }
 c.restore()
 }
 c.fillStyle='#ffedc7';c.shadowBlur=4;c.shadowColor='#080209'
 c.font=Math.max(15,Math.min(22,size*.28))+'px BoltDigits,Georgia'
 c.lineWidth=3;c.strokeStyle='#13070cc9'
 c.strokeText(list[0],origin,size*.52+15);c.fillText(list[0],origin,size*.52+15)
 c.restore()
}
export function recap(counts,container){
 container.replaceChildren()
 let i=0
 for(const [name,total] of counts){
 const item=document.createElement('span'),art=document.createElement('canvas')
 item.style.setProperty('--delay',Math.min(i++*58,650)+'ms')
 item.title=name+' × '+total;item.setAttribute('aria-label',item.title)
 art.width=art.height=128;art.getContext('2d').drawImage(icon(name),0,0,128,128)
 const n=document.createElement('b');n.textContent=total
 item.append(art,n);container.append(item)
 }
}
