// Kör efter npm run build med samma Playwright-installation som tests/tour.cjs.
const assert=require("node:assert/strict")
const path=require("node:path")
const {webkit,chromium,devices}=require("playwright")

async function check(engine,options,executablePath){
 const browser=await engine.launch({executablePath})
 try{
  const errors=[],files=[]
  const front="/bilder/ett-plat.webp",day="/bilder/ett-plat-dag.webp"
  let release
  const slow=new Promise(resolve=>{release=resolve})
  // WebKit can reuse a decoded photo on reload. Isolate each simulated failure.
  async function visit(broken=""){
   const page=await browser.newPage({...options,reducedMotion:"reduce"})
   page.setDefaultTimeout(7500)
   page.on("pageerror",error=>errors.push(error.message))
   await page.route("**/*",async route=>{
    const url=new URL(route.request().url())
    if(url.origin!=="https://scandica.test")return route.abort()
    const file=url.pathname==="/"?"/index.html":url.pathname
    files.push(file)
    if(file===broken)return route.abort()
    if(file===day)await slow
    return route.fulfill({path:path.resolve("dist"+file)})
   })
   const hero=page.locator(".hero .pic0")
   const toggle=page.locator(".hero .light-toggle")
   const visible=()=>hero.locator("img[data-visible=true]").getAttribute("src")
   const daylight=()=>hero.locator(".daylight[data-visible=true]").waitFor()
   await page.goto("https://scandica.test/",{waitUntil:"networkidle"})
   return {page,toggle,visible,daylight}
  }
  const {page,toggle,visible,daylight}=await visit()
  assert.equal(await visible(),front)
  assert.deepEqual(files.filter(file=>file.endsWith("-dag.webp")),[])
  const request=page.waitForRequest("**"+day)
  await toggle.click()
  await request
  assert.equal(await visible(),front,"Kvällsbilden ska synas medan dagbilden laddas")
  release()
  await daylight()
  assert.equal(await visible(),day)
  await toggle.click()
  assert.equal(await visible(),front)
  await toggle.click()
  await daylight()
  assert.equal(files.filter(file=>file===day).length,1)
  await page.reload({waitUntil:"networkidle"})
  await daylight()
  await page.close()
  const missingNight=await visit(front)
  await missingNight.daylight()
  assert.equal(await missingNight.visible(),day,"Använd dagbilden om kvällsbilden saknas")
  await missingNight.page.close()
  const missingDay=await visit(day)
  const failed=missingDay.page.waitForEvent("requestfailed",req=>req.url().endsWith(day))
  await missingDay.toggle.click()
  await failed
  await missingDay.page.waitForLoadState("networkidle")
  assert.equal(await missingDay.visible(),front,"Behåll kvällsbilden om dagbilden saknas")
  assert.deepEqual(errors,[])
  console.log(engine.name(),"OK – dagbilder, långsam hämtning, sparat ljus och reservbilder.")
 }finally{await browser.close()}
}
Promise.all([
 check(webkit,devices["iPhone 13"],webkit.executablePath()),
 check(chromium,devices["Pixel 7"],process.env.CHROMIUM_PATH)
]).catch(error=>{console.error(error);process.exitCode=1})
