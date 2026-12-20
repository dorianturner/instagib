const get=id=>document.getElementById(id),buf={},songs=['you','gravity','rightnow','confess','delfino','still','somuch','proceed','brightday','voyager'],titles=['Oppidan / You and I','Oppidan / Gravity','LNRT / Right Now','Disclosure / Confess to Me','Oppidan / Delfino Square','GLM-RST / Still Love You (Slowed)','Gramatik / So Much for Love','GRiZMATiK / As We Proceed','Gramatik / A Bright Day (Phat Cut)','Gramatik / Voyager Twins']
let duck,timer,ac,out,killBus,deathBus,muted=false,index=-1
const track=new Audio()
const source=k=>window.musicURLs[k]
function select(i){index=i;track.src=source(songs[i]);get('song').textContent=titles[i]+'    ⏭';playMusic()}
const bag=[]
function nextSong(){
 if(!bag.length)bag.push(...songs.keys())
 // Equal odds among remaining tracks. Exclude the last track on refill.
 const skip=bag.length>1?bag.indexOf(index):-1
 let slot=Math.floor(Math.random()*(bag.length-Number(skip>=0)))
 if(skip>=0&&slot>=skip)slot++
 select(bag.splice(slot,1)[0])
}
function playMusic(){
 if(!track.src||!track.paused)return
 track.play().catch(e=>{if(e.name!=='AbortError'&&e.name!=='NotAllowedError')console.warn(e)})
}
track.volume=get('music').value*.006
if(window.musicURLs.you)nextSong()
else {get('song').hidden=true;get('music').parentElement.hidden=true}
track.onended=nextSong
get('song').onclick=()=>window.musicURLs.you&&nextSong()
function levels(){track.volume=muted?0:get('music').value*.006;if(out)for(const bus of [out,killBus,deathBus])bus.gain.value=get('fx').value*.014}
get('music').oninput=get('fx').oninput=levels
export function toggle(){muted=!muted;levels()}
// Trim decoded PCM, including codec padding. Keep a 2 ms lead-in with a
// short ramp to retain the attack without a discontinuity on the first sample.
function trimHit(key,b){
 if(key.startsWith('metal_'))return trimHit('longbow',b)
 if(key!=='normal'&&key!=='head'&&key!=='death'&&key!=='longbow')return b
 let onset=b.length
 for(let i=0;i<b.numberOfChannels;i++){
 const data=b.getChannelData(i)
 for(let j=0;j<onset;j++)if(Math.abs(data[j])>=(key==='longbow'?.03:.1)){onset=j;break}
 }
 const cut=onset-Math.round(.002*b.sampleRate)
 if(cut<=0||onset===b.length)return b
 const clip=ac.createBuffer(b.numberOfChannels,b.length-cut,b.sampleRate)
 for(let i=0;i<b.numberOfChannels;i++){
 const data=clip.getChannelData(i)
 data.set(b.getChannelData(i).subarray(cut))
 const ramp=Math.min(data.length,Math.round(.0008*b.sampleRate))
 for(let j=0;j<ramp;j++)data[j]*=j/ramp
 }
 return clip
}
function prime(){
 if(!ac){
 ac=new AudioContext({latencyHint:'interactive'})
 // Trim hits and deaths after compression, keeping the music and weapon levels intact.
 // Reserve headroom for simultaneous transients. The curve is linear up to 0.90.
 const sum=ac.createGain(),guard=ac.createWaveShaper()
 sum.gain.value=.25
 guard.curve=Float32Array.from({length:8193},(_,i)=>{
 const x=(i-4096)/1024,a=Math.abs(x)
 return a<=.9?x:Math.sign(x)*(.9+.095*Math.tanh((a-.9)/.095))
 })
 sum.connect(guard).connect(ac.destination)
 function bus(db){
 const input=ac.createGain(),trim=ac.createGain()
 trim.gain.value=10**(db/20)
 input.connect(ac.createDynamicsCompressor()).connect(trim).connect(sum)
 return input
 }
 out=bus(0);killBus=bus(3);deathBus=bus(-3)
 for(let k of Object.keys(window.samples))if(!songs.includes(k)){
 let raw=Uint8Array.from(atob(window.samples[k]),s=>s.charCodeAt(0))
 ac.decodeAudioData(raw.buffer).then(b=>buf[k]=trimHit(k,b)).catch(e=>console.error(k,e))
 }
 }
 }
 prime()
 // Browsers may reject initial autoplay. Retry within a trusted gesture.
 for(const event of ['pointerdown','keydown'])document.addEventListener(event,playMusic,true)
 export function start(){clearTimeout(timer);levels();ac.resume();playMusic()
}
export function stop(finish=false){clearTimeout(timer);if(finish)timer=setTimeout(()=>ac?.suspend(),1100);else ac?.suspend()}
const clips={
 revive:[['revive',.82,1]],
 // Lead with string snap, then the mechanism, low impact and a short room reflection.
 shot:[['longbow',1.05,1],['heavy',.58,1.12,.002],['impactPunch_heavy',.44,.76],['longbow',.16,.87,.074]],
 flyby:[['flyby',.76,1]],stone:[['impactMining',.15,1.12,.045]],
 enemy:[['longbow',.34,1],['heavy',.19,1.12,.002]],
 hit:[['normal',1,1]],head:[['head',1.5,1],['impactPunch_heavy',1.14,.72],['impactGlass_medium',.65,1.36,.04]],
 jump:[['footstep_concrete',.34,1.12]],land:[['impactSoft_heavy',.55,1.1]],boost:[['dash',1.27,.9],['cloth_2',.62,1.14]],death:[['death',1,1]]
}
export function sound(id,pan=0,strength=1){
 if(id==='head'||id==='hit'){clearTimeout(duck);track.volume*=.34;duck=setTimeout(levels,480)}
 for(let [key,vol,rate,delay=0] of clips[id]){
 if(!buf[key]||ac.state!=='running')continue
 let b=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner()
 b.buffer=buf[key];b.playbackRate.value=rate;g.gain.value=vol*strength;p.pan.value=pan
 b.start(ac.currentTime+delay)
 b.connect(p).connect(g).connect(id==='death'?deathBus:(id==='head'||id==='hit')?killBus:out)
 }
}
if(location.hash==='#inspect')window.mix=()=>[track.currentTime,index,Object.keys(buf)]

// Use the Web Audio clock for the accents so HUD frame pacing never
// changes their rhythm. Keep the original hit transient clear.
const cues={
 Headshot:['metal_latch',1.38],Midair:['cloth_2',1.46],Longshot:['impactMining',.79],
 'Crotch Shot':['metal_latch',.63],Dogfight:['metal_latch',1.12],Grounded:['cloth_2',.8],
 'Point Blank':['impactPunch_heavy',.9],Flickshot:['dash',1.68],Revenge:['heavy',.73],
 Kingslayer:['impactMining',.61],Untouchable:['impactGlass_medium',1.43],
 'Thread the Needle':['metal_click',1.8]
}
export function reward(names,summary=false){
 if(!names.length||ac.state!=='running')return
 const n=Math.min(names.length,summary?6:8)
 const time=ac.currentTime+(summary?.045:.085)
 function play(key,vol,rate,when){
 if(!buf[key])return
 const source=ac.createBufferSource(),gain=ac.createGain()
 source.buffer=buf[key];source.playbackRate.value=rate
 gain.gain.setValueAtTime(vol,when)
 gain.gain.exponentialRampToValueAtTime(.0001,when+.19)
 source.connect(gain).connect(out);source.start(when);source.stop(when+.2)
 }
 for(let i=0;i<n;i++){
 const at=time+i*.075,pitch=2**(i/12)
 play('metal_click',summary?.33:.56,pitch,at)
 const [key,rate]=cues[names[i]]||['metal_latch',.92]
 if(!summary)play(key,i?.14:.29,rate*pitch,at)
 }
 if(!summary&&n>1)play('impactGlass_medium',.12,1.48,time+n*.075)
}
