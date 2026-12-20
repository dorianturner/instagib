import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFile} from 'node:fs/promises'
const source=(await readFile('src/audio.js','utf8')).split('function levels')[0]
const starts=new Set()
for(const sample of [.01,.24,.42,.56,.68,.94]){
 const song={value:50}
 let audio
 const ctx={Audio:class{
 constructor(){audio=this;this.played=0}
 set src(k){this.key=k;this.paused=true}
 get src(){return this.key}
 play(){this.played++;this.paused=false;return Promise.resolve()}
 },window:{musicURLs:{you:'you',gravity:'gravity',rightnow:'rightnow',confess:'confess',delfino:'delfino',still:'still'}},document:{getElementById:()=>song},Math:{floor:Math.floor,random:()=>sample}}
 vm.runInNewContext(source,ctx)
 starts.add(audio.src)
 let last
 for(let round=0;round<5;round++){
 const tracks=new Set()
 for(let j=0;j<6;j++){
 assert.notEqual(last,audio.src)
 tracks.add(last=audio.src)
 assert.ok(song.textContent.includes({you:'You and I',gravity:'Gravity',rightnow:'Right Now',confess:'Confess to Me',delfino:'Delfino Square',still:'Still Love You (Slowed)'}[last]))
 if(j===1)song.onclick();else audio.onended()
 }
 assert.equal(tracks.size,6)
 assert.equal(audio.played,1+(round+1)*6)
 }
}
assert.equal(starts.size,6)
console.log('Random starts, titles, skips and non-repeating shuffle cycles passed')
