// Frivilligt mobiltest efter npm run build, med Playwright installerat lokalt.
// npm install --no-save --package-lock=false playwright@1.62.1
// npx playwright install webkit chromium
// node tests/tour.cjs
const assert=require("node:assert/strict")
const path=require("node:path")
const {webkit,chromium,devices}=require("playwright")

async function testTour(engine,device,executablePath){
 const browser=await engine.launch({executablePath})
 try{
  const viewport={width:390,height:700}
  const page=await browser.newPage({...devices[device],viewport})
  page.setDefaultTimeout(10000)
  const errors=[],photos=new Set()
  let documents=0,failHall=true
  let release
  const deferred=new Promise(resolve=>{release=resolve})
  page.on("pageerror",error=>errors.push(error.message))
  page.on("crash",()=>errors.push("Browser crash"))
  // Serve only the local build, with a slow first photo and a failed foyer load.
  await page.route("**/*",route=>{
   const url=new URL(route.request().url())
   if(url.origin!=="https://tour.test")return route.abort()
   if(route.request().resourceType()==="document")documents++
   const file=url.pathname==="/"?"/index.html":url.pathname
   if(file.startsWith("/bilder/"))photos.add(file)
   const serve=()=>route.fulfill({path:path.resolve("dist"+file)})
   if(file.endsWith("/portrait-1.webp"))return deferred.then(serve)
   if(file.endsWith("/portrait-forrum.webp")&&failHall)return route.abort()
   return serve()
  })
  const tap=selector=>page.locator(selector).tap()
  const wait=selector=>page.locator(selector).waitFor()
  const sauna="dialog.inside:not(.waiting,.failed) .visit:not(.crossing,.foyer)"
  const hall="dialog.inside:not(.waiting,.failed) .visit.foyer:not(.crossing)"
  await page.goto("https://tour.test/")
  photos.clear()
  await tap(".play")
  await wait("dialog.loading")
  assert.equal(await page.locator(".room-jump").isVisible(),false)
  assert.equal(await page.locator(".tour .close").isVisible(),true)
  await page.touchscreen.tap(200,350)
  await wait("dialog.loading")
  release()
  await wait("dialog.entering")
  assert.equal(await page.locator(".entry-travel").count(),0)
  await page.setViewportSize({...viewport,height:745})
  assert.equal(await page.locator("dialog.entering").count(),1)
  await wait(sauna)
  await tap(".room-jump")
  await wait(".tour-error")
  failHall=false
  await tap(".tour-error button")
  await wait(".visit.crossing")
  assert.equal(await page.locator(".pass-space").count(),0)
  await page.setViewportSize(viewport)
  assert.equal(await page.locator(".visit.crossing").count(),1)
  await wait(hall)
  await tap(".outlet-spot")
  await tap(".room-jump")
  await wait(sauna)
  assert(!photos.has("/bilder/gran-natur.webp"))
  assert(!photos.has("/bilder/forrum.webp"))
  await tap(".room-jump")
  await wait(".visit.crossing")
  await page.setViewportSize({width:740,height:375})
  await wait(hall)
  await page.waitForFunction(()=>document.querySelector(".foyer-photo img").currentSrc.endsWith("/forrum.webp"))
  await tap(".room-jump")
  await wait(sauna)
  await tap(".tour .close")
  await page.emulateMedia({reducedMotion:"reduce"})
  await tap(".play")
  await wait(sauna)
  for(const id of [2,3,1]){
   await tap(".model-view button:nth-child("+id+")")
   await wait(".visit.model-"+id)
   assert.equal(await page.locator(".model-view button[aria-pressed=true]").textContent(),"Bastu "+id)
   assert.equal(await page.locator(".visit-actions a").textContent(),"Visa Bastu "+id)
   assert.equal(await page.locator(".room-jump").count(),id===1?1:0)
  }
  await tap(".room-jump")
  await wait(hall)
  await tap(".tour .close")
  await page.locator("body.modal-open,dialog.tour").first().waitFor({state:"detached"})
  assert.equal(documents,1)
  assert.deepEqual(errors,[])
  console.log(engine.name(),device,"OK")
 }finally{await browser.close()}
}
async function run(){
 await testTour(webkit,"iPhone 13",webkit.executablePath())
 await testTour(chromium,"Pixel 7",process.env.CHROMIUM_PATH)
}
run().catch(error=>{console.error(error);process.exitCode=1})
