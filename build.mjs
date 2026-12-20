import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {mkdir,readFile,readdir,writeFile,rm} from 'node:fs/promises'

const relay=process.env.BOLT_RELAY || process.env.VESPER_RELAY || ''
if(relay && new URL(relay).protocol!=='wss:')throw Error('BOLT_RELAY must be a wss:// URL')
const {outputFiles}=await build({entryPoints:['src/game.js'],bundle:true,minify:true,write:false,target:'es2020'})
const script=outputFiles[0].text
const samples={},tracks={},embedded={},musicTags=[]
const media=new Map()
function asset(name,data){
 const hash=createHash('sha256').update(data).digest('hex').slice(0,12)
 const url='media/'+hash+'-'+name
 media.set(url,data)
 return url
}
const image=await readFile('art.webp')
const art=asset('art.webp',image)
const js=asset('game.js',script)
for(const file of (await readdir('audio')).sort()){
 // Never package the retired squeak or original shot.
 if(['creak_1.mp3','crossbow.mp3','rain.mp3','draft.mp3','furnace.mp3','stream.mp3','drip.mp3'].includes(file))continue
 if(!file.endsWith('.mp3'))throw Error('Expected MP3 audio: '+file)
 const key=file.slice(0,-4),bytes=await readFile('audio/'+file)
 if(['brightday','confess','delfino','gravity','proceed','rightnow','somuch','still','voyager','you'].includes(key)){
 tracks[key]=asset(file,bytes)
 if(process.argv.includes('--standalone')){
 embedded[key]=true
 musicTags.push('<script type="application/octet-stream" data-track="'+key+'">'+bytes.toString('base64')+'</script>')
 }
 }else samples[key]=bytes.toString('base64')
}
const arenaImages=await Promise.all(['cathedral','bellfoundry','mourning','saints'].map(async n=>'data:image/jpeg;base64,'+(await readFile('docs/vote/'+n+'.jpg')).toString('base64')))
const template=await readFile('src/head.html','utf8')
function page(bg,music,entry){
 const config=JSON.stringify({arenaImages,samples,musicURLs:music,BOLT_RELAY:relay,BOLT_STANDALONE:music===embedded}).replaceAll('<','\\u003c')
 return template.replace('url(ART)','url('+bg+')')+'<script>Object.assign(window,'+config+')</script>'+entry+'</body></html>'
}
await rm('dist/media',{recursive:true,force:true})
await mkdir('dist/media',{recursive:true})
for(const [file,data] of media)await writeFile('dist/'+file,data)
await writeFile('dist/index.html',page(art,tracks,'<script src="'+js+'"></script>'))
if(process.argv.includes('--standalone')){
 await writeFile('BOLT.html',page('data:image/webp;base64,'+image.toString('base64'),embedded,musicTags.join('')+'<script>'+script+'</script>'))
}
