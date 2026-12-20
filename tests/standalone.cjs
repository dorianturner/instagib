// Optional real-browser frame pacing check. Run after npm run standalone.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
async function main(){
 const browser=await chromium.launch(process.env.CHROME_PATH?
   {executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1080},offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(process.argv[2]||'BOLT.html').href+'#inspect')
  await page.click('#start')
  await page.click('#fight')
  const results=[]
  for(let map=0;map<4;map++){
   if(map){
    await page.evaluate(()=>inspectGame.advance(123))
    await page.locator('#ballot button:visible').first().waitFor()
    assert.equal(await page.locator('#ballot button:visible').count(),3)
    await page.locator('#ballot button').nth(map).click()
    await page.click('#rematch')
   }
   await page.waitForFunction(id=>inspectGame.state().running&&inspectGame.state().map===id,map)
   const metrics=await page.evaluate(async()=>{
    const times=[],start=performance.now(),hud=document.getElementById('hud')
    let last=0,frame=0,k=0
    const mouse=button=>hud.dispatchEvent(new MouseEvent('mousedown',{button,bubbles:true}))
    while(performance.now()-start<11000){
     const now=await new Promise(requestAnimationFrame)
     if(last)times.push(now-last)
     last=now
     if(++frame%75===1){
      const key=k++%2?'KeyA':'KeyD'
      for(const code of ['KeyA','KeyD','Space']){
       document.dispatchEvent(new KeyboardEvent(code===key||code==='Space'?'keydown':'keyup',{code,bubbles:true}))
      }
      mouse(0)
     }
     if(frame%129===0)mouse(2)
    }
    times.sort((x,y)=>x-y)
    const at=q=>+times[Math.floor(q*(times.length-1))].toFixed(1)
    return {frames:frame,p50:at(.5),p95:at(.95),p99:at(.99),max:at(1),
      over17ms:times.filter(x=>x>17).length,width:document.querySelector('#screen').width,
      shots:inspectGame.state().actors[0].shots,musicSeconds:mix()[0].toFixed(1)}
   })
   assert.ok(metrics.shots>0)
   results.push({map,...metrics})
  }
  console.table(results)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
