import {acoustics,echo,silence} from './room'
const get=id=>document.getElementById(id),buf={},songs=['you','gravity','rightnow','confess','delfino','still','somuch','proceed','brightday','voyager'],titles=['Oppidan / You and I','Oppidan / Gravity','LNRT / Right Now','Disclosure / Confess to Me','Oppidan / Delfino Square','GLM-RST / Still Love You (Slowed)','Gramatik / So Much for Love','GRiZMATiK / As We Proceed','Gramatik / A Bright Day (Phat Cut)','Gramatik / Voyager Twins']
let duck,timer,ac,out,killBus,deathBus,muted=false,index=-1
// Unpack offline tracks once, before gameplay. Keep megabyte-long data URLs
// out of media events, the JS bundle and input retry handlers.
function decode(text){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text)
 const raw=atob(text),bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 return bytes
}
if(window.BOLT_STANDALONE){
 for(const tag of document.querySelectorAll('script[data-track]')){
 const mp3=new Blob([decode(tag.textContent)],{type:'audio/mpeg'})
 window.musicURLs[tag.dataset.track]=URL.createObjectURL(mp3)
 tag.remove()
 }
}
const track=new Audio()
const source=k=>window.musicURLs[k]
let pausedByUser=false,cursor=-1
const history=[]
function select(i){
 index=i;track.src=source(songs[i])
 const [artist,title]=titles[i].split(' / ')
 get('artist').textContent=artist
 get('song').textContent=title
 playMusic()
}
const bag=[]
function nextSong(){
 if(cursor+1<history.length)return select(history[++cursor])
 if(!bag.length)bag.push(...songs.keys())
 // Equal odds among remaining tracks. Exclude the last track on refill.
 const skip=bag.length>1?bag.indexOf(index):-1
 let slot=Math.floor(Math.random()*(bag.length-Number(skip>=0)))
 if(skip>=0&&slot>=skip)slot++
 history.push(bag.splice(slot,1)[0])
 if(history.length>100)history.shift()
 cursor=history.length-1
 select(history[cursor])
}
function playMusic(){
 if(pausedByUser||index<0||!track.paused)return
 track.play().catch(e=>{if(e.name!=='AbortError'&&e.name!=='NotAllowedError')console.warn(e)})
}
track.volume=get('music').value*.008
if(window.musicURLs.you)nextSong()
else {get('player').hidden=true;get('music').parentElement.hidden=true}
track.onended=nextSong
get('nextTrack').onclick=()=>window.musicURLs.you&&nextSong()
get('previousTrack').onclick=()=>{
 if(cursor>0)select(history[--cursor])
 else track.currentTime=0
}
let awardBus
function levels(){track.volume=muted?0:get('music').value*.008;if(out)for(const bus of [out,killBus,deathBus,awardBus])bus.gain.value=get('fx').value*.014}
get('fx').oninput=levels
export function toggle(){
 if(+music.value===0){music.value=36;music.dispatchEvent(new Event('input'));return}
 muted=!muted;paintVolume();levels()
}
const playButton=get('playTrack'),seek=get('seek'),volume=get('volume'),music=get('music')
function paintVolume(){
 volume.value=muted?0:music.value
 volume.style.setProperty('--fill',volume.value+'%')
 get('muteTrack').setAttribute('aria-pressed',volume.value==='0')
}
music.addEventListener('input',()=>{muted=false;paintVolume();levels()})
volume.oninput=()=>{
 music.value=volume.value
 music.dispatchEvent(new Event('input'))
}
get('muteTrack').onclick=toggle
paintVolume()
function playback(){
 playButton.setAttribute('aria-label',track.paused?'Play':'Pause')
 get('player').classList.toggle('playing',!track.paused)
}
playButton.onclick=()=>{
 pausedByUser=!track.paused
 if(pausedByUser)track.pause()
 else playMusic()
}
track.onplay=track.onpause=playback
function clock(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')}
function progress(){
 if(document.querySelector('main').classList.contains('away'))return
 const duration=Number.isFinite(track.duration)?track.duration:0
 seek.disabled=!duration;seek.max=duration||1
 seek.value=track.currentTime
 seek.style.setProperty('--fill',100*seek.value/seek.max+'%')
 get('elapsed').textContent=clock(track.currentTime)
 get('length').textContent=clock(duration)
 seek.setAttribute('aria-valuetext',clock(track.currentTime)+' of '+clock(duration))
}
seek.oninput=()=>{track.currentTime=+seek.value;progress()}
track.ontimeupdate=track.ondurationchange=track.onloadedmetadata=progress
new MutationObserver(progress).observe(document.querySelector('main'),{attributes:true,attributeFilter:['class']})
progress()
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
 out=bus(0);killBus=bus(3);deathBus=bus(-3);awardBus=bus(4)
 acoustics(ac,buf,out)
 for(let k of Object.keys(window.samples))if(!songs.includes(k)){
 const raw=decode(window.samples[k])
 ac.decodeAudioData(raw.buffer).then(b=>buf[k]=trimHit(k,b)).catch(e=>console.error(k,e))
 }
 }
 }
 prime()
 // Browsers may reject initial autoplay. Retry within a trusted gesture.
 for(const event of ['pointerdown','keydown'])document.addEventListener(event,e=>{if(!playButton.contains(e.target))playMusic()},true)
 export function start(){clearTimeout(timer);levels();ac.resume();playMusic()
}
export function stop(finish=false){silence();clearTimeout(timer);if(finish)timer=setTimeout(()=>ac?.suspend(),1100);else ac?.suspend()}
const clips={
 revive:[['revive',.82,1]],
 // Lead with string snap, then the mechanism, low impact and a short room reflection.
 shot:[['longbow',1.05,1],['heavy',.58,1.12,.002],['impactPunch_heavy',.44,.76],['longbow',.1,.87,.074]],
 flyby:[['flyby',.76,1]],
 hit:[['normal',1,1]],head:[['head',1.5,1],['impactPunch_heavy',1.14,.72],['impactGlass_medium',.65,1.36,.04]],
 hop:[['dash',.42,1.55],['metal_click',.5,1.5]],
 jump:[['footstep_concrete',.34,1.12]],land:[['impactSoft_heavy',.55,1.1]],boost:[['dash',1.27,.9],['cloth_2',.62,1.14]],death:[['death',1,1]]
}
export function sound(id,pan=0,strength=1){
 if(id==='head'||id==='hit'){clearTimeout(duck);track.volume*=.34;duck=setTimeout(levels,480)}
 for(let [key,vol,rate,delay=0] of clips[id]){
 if(!buf[key]||ac.state!=='running')continue
 let b=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner()
 b.buffer=buf[key];b.playbackRate.value=rate;g.gain.value=vol*strength;p.pan.value=pan
 b.start(ac.currentTime+delay)
 if(id==='shot'||id==='land'||id==='boost')echo(g)
 b.connect(p).connect(g).connect(id==='death'?deathBus:(id==='head'||id==='hit')?killBus:out)
 }
}
if(location.hash==='#inspect')window.mix=()=>[track.currentTime,index,Object.keys(buf)]

// A hard pawl, a heavier second detent and a pitched steel tail.
const intervals=[0,4,7,12,16]
export function reward(names,summary=false,index=0){
 if(!names.length||ac.state!=='running')return
 const time=ac.currentTime
 function play(key,vol,rate,when,length){
 if(!buf[key])return
 const source=ac.createBufferSource(),gain=ac.createGain()
 source.buffer=buf[key];source.playbackRate.value=rate
 gain.gain.setValueAtTime(vol,when)
 gain.gain.setValueAtTime(vol,when+length*.4)
 gain.gain.exponentialRampToValueAtTime(.0001,when+length)
 source.connect(gain).connect(awardBus);source.start(when);source.stop(when+length+.01)
 }
 names.forEach((name,i)=>{
 const at=time+i*.132,pitch=2**(intervals[Math.min(4,index+i)]/12)
 const level=summary?.42:1
 play('metal_click',2.4*level,pitch,at,.13)
 play('metal_latch',1.06*level,.84*pitch,at+.023,.19)
 play('metal_strike',.88*level,.78*pitch,at+.052,.31)
 if(!summary)play('metal_press',name==='Killstreak'?.92:.58,.7*pitch,at+.034,.24)
 })
}
