import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFile} from 'node:fs/promises'
const source=(await readFile('src/audio.js','utf8')).split('function levels')[0]
const starts=new Set()
for(const sample of [.01,.24,.42,.68,.94]){
 const song={}
 let audio
 const ctx={Audio:class{constructor(){audio=this}},window:{musicURLs:{you:'you',gravity:'gravity',white:'white',delfino:'delfino',still:'still'}},document:{getElementById:()=>song},Math:{floor:Math.floor,random:()=>sample}}
 vm.runInNewContext(source,ctx)
 starts.add(audio.src)
 let last
 for(let round=0;round<5;round++){
 const tracks=new Set()
 for(let j=0;j<5;j++){
 assert.notEqual(last,audio.src)
 tracks.add(last=audio.src)
 assert.ok(song.textContent.includes({you:'You and I',gravity:'Gravity',white:'White Noise',delfino:'Delfino Square',still:'Still Love You (Slowed)'}[last]))
 if(j===1)song.onclick();else audio.onended()
 }
 assert.equal(tracks.size,5)
 }
}
assert.equal(starts.size,5)
console.log('Random starts, titles, skips and non-repeating shuffle cycles passed')
