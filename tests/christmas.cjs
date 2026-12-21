// Kör efter npm run build med samma Playwright-installation som tests/tour.cjs.
const assert=require("node:assert/strict")
const path=require("node:path")
const {webkit,chromium,devices}=require("playwright")
const origin="https://scandica.test"
async function check(engine,options,executablePath){
 const browser=await engine.launch({executablePath})
 try{
  const page=await browser.newPage({...options,timezoneId:"America/Los_Angeles",reducedMotion:"reduce"})
  const errors=[],images=[]
  page.setDefaultTimeout(19500)
  page.on("pageerror",error=>errors.push(error.message))
  await page.route("**/*",route=>{
   const url=new URL(route.request().url())
   if(url.origin!==origin||url.pathname.startsWith("/api/")){
    errors.push("Oväntat anrop "+url.pathname)
    return route.abort()
   }
   if(url.pathname.startsWith("/jul/"))images.push(url.pathname)
   const file=url.pathname==="/"?"/index.html":url.pathname+(path.extname(url.pathname)?"":".html")
   return route.fulfill({path:path.resolve("dist"+file)})
  })
  const locate=s=>page.locator(s)
  const click=name=>page.getByRole("button",{name,exact:true}).click()
  const crop=()=>locate(".hero .pic0 img").first().evaluate(img=>getComputedStyle(img).objectPosition)
  await page.clock.install({time:new Date("2027-01-01T22:59:00Z")})
  await page.addInitScript(()=>{if(!sessionStorage.getItem("scandica-vinter"))sessionStorage.setItem("scandica-vinter",String(Date.now()))})
  await page.goto(origin+"/")
  await locate(".julknapp").waitFor()
  const original=await crop()
  assert.equal(await locate(".julscen").count(),0)
  assert.equal(images.length,0)
  await page.emulateMedia({reducedMotion:"no-preference"})
  const greeting=locate(".julhalsning")
  await greeting.waitFor()
  assert.equal(new Set(images).size,5)
  assert.equal(await greeting.textContent(),"God Jul & Gott nytt År alla bastuälskare.")
  const rect=await greeting.boundingBox()
  assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=page.viewportSize().width)
  await click("Pausa julscenen")
  await locate(".hero .light-toggle").click()
  await page.clock.fastForward(1100)
  assert.ok(await greeting.isVisible())
  await click("Spela julscenen")
  await greeting.waitFor({state:"hidden"})
  // Ingen erbjudanderuta ovanpå hoppet. Spela även sista posen på laven.
  await page.waitForFunction(()=>!document.querySelector(".julscen canvas[data-visit]")||document.querySelector(".visit-popup"))
  assert.equal(await locate(".julscen canvas[data-visit]").count(),0)
  await locate(".visit-popup").waitFor()
  await locate(".popup-close").click()
  assert.equal(await locate(".julscen").count(),1)
  await locate(".hero .light-toggle").click()
  await click("Nästa modell")
  assert.equal(await locate(".julscen,.julknapp").count(),0)
  await click("Föregående modell")
  await locate(".julscen").waitFor()
  await page.clock.fastForward(61000)
  await locate(".julknapp").waitFor({state:"detached"})
  assert.equal(await locate(".julscen,[data-jul]").count(),0)
  assert.equal(await crop(),original)
  images.length=0
  await page.reload()
  await locate(".visit-tab").waitFor()
  assert.equal(await locate(".julscen,.julknapp").count(),0)
  assert.equal(await crop(),original)
  assert.deepEqual(images,[])
  assert.deepEqual(errors,[])
  console.log(engine.name(),page.viewportSize(),"OK – hälsning, paus, ljus, modeller, minskad rörelse, återställning och omladdning.")
 }finally{await browser.close()}
}
Promise.all([
 check(webkit,devices["iPhone 13"],webkit.executablePath()),
 check(chromium,{viewport:{width:1440,height:900}},process.env.CHROMIUM_PATH)
]).catch(error=>{console.error(error);process.exitCode=1})
