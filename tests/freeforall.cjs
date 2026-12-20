// Optional standalone free-for-all regression check. Use the same setup as standalone.cjs.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
async function main(){
 const browser=await chromium.launch(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
 try{
 const page=await browser.newPage({viewport:{width:820,height:461},offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(process.argv[2]||'BOLT.html').href+'#inspect')
 page.setDefaultTimeout(9000)
 for(const map of [0,1,2,3,null]){
 await page.click('#start')
 const mode=map===null?'duel':'deathmatch'
 await page.click('#modePicker [data-mode='+mode+']')
 assert.equal(await page.locator('#modePicker svg:visible').count(),4)
 assert.ok(await page.evaluate(()=>[...document.querySelectorAll('#mapPicker img')].filter(i=>i.naturalWidth>0).length===4))
 await page.locator('#mapPicker button').nth(map??0).click()
 await page.click('#fight')
 await page.waitForFunction(()=>inspectGame.state().running)
 const state=await page.evaluate(()=>inspectGame.state())
 assert.equal(state.mode,mode)
 assert.equal(state.map,map??0)
 assert.equal(state.actors.length,map===null?2:5)
 assert.equal(await page.locator('#modePicker [aria-pressed=true] text').last().textContent(),map===null?'10':'20')
 if(map===null)break
 const scores=await page.evaluate(()=>{
 for(let i=0;i<300;i++)inspectGame.advance(.1)
 return inspectGame.state().actors.map(a=>[a.shots,a.kills,a.deaths])
 })
 console.log(map,scores)
 assert.equal(scores.reduce((n,a)=>n+a[1]-a[2],0),0)
 assert.ok(scores.some(a=>a[0]>0))
 await page.evaluate(()=>document.exitPointerLock())
 await page.click('#home')
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
