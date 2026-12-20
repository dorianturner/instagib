import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFile} from 'node:fs/promises'
const source=(await readFile('src/audio.js','utf8')).replace(/^import .*$/gm,'').split('function levels')[0]
const starts=new Set()
for(const sample of Array.from({length:10},(_,i)=>(i+.5)/10)){
 const song={},els={song,music:{value:50},previousTrack:{},nextTrack:{},artist:{}}
 let audio
 const ctx={Audio:class{
 constructor(){audio=this;this.played=0}
 set src(k){this.key=k;this.paused=true}
 get src(){return this.key}
 play(){this.played++;this.paused=false;return Promise.resolve()}
 },window:{musicURLs:{you:'you',gravity:'gravity',rightnow:'rightnow',confess:'confess',delfino:'delfino',still:'still',somuch:'somuch',proceed:'proceed',brightday:'brightday',voyager:'voyager'}},document:{getElementById:id=>els[id]},Math:{floor:Math.floor,random:()=>sample}}
 vm.runInNewContext(source,ctx)
 starts.add(audio.src)
 let last
 for(let round=0;round<5;round++){
 const tracks=new Set()
 for(let j=0;j<10;j++){
 assert.notEqual(last,audio.src)
 tracks.add(last=audio.src)
 assert.ok(song.textContent.includes({you:'You and I',gravity:'Gravity',rightnow:'Right Now',confess:'Confess to Me',delfino:'Delfino Square',still:'Still Love You (Slowed)',somuch:'So Much for Love',proceed:'As We Proceed',brightday:'A Bright Day (Phat Cut)',voyager:'Voyager Twins'}[last]))
 if(j===1)els.nextTrack.onclick();else audio.onended()
 }
 assert.equal(tracks.size,10)
 assert.equal(audio.played,1+(round+1)*10)
 }
 const current=audio.src
 els.previousTrack.onclick()
 assert.notEqual(current,audio.src)
 els.nextTrack.onclick()
 assert.equal(current,audio.src)
}
assert.equal(starts.size,10)
console.log('Random starts, titles, skips and non-repeating shuffle cycles passed')
