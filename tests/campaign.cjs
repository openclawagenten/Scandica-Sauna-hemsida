// Lokalt efter npm run build med samma Playwright-installation som tests/tour.cjs.
const assert=require("node:assert/strict")
const path=require("node:path")
const {webkit,chromium,devices}=require("playwright")
const origin="https://scandica.test"
const amounts=async selector=>(await selector.allTextContents()).map(s=>Number(s.replace(/\D/g,"")))

async function test(engine,device,executablePath){
 const browser=await engine.launch({executablePath})
 try{
  const page=await browser.newPage({...devices[device],reducedMotion:"reduce"})
  page.setDefaultTimeout(7500)
  const errors=[]
  page.on("pageerror",error=>errors.push(error.message))
  await page.route("**/*",route=>{
   const url=new URL(route.request().url())
   if(url.origin!==origin||url.pathname.startsWith("/api/")){
    errors.push("Oväntat anrop "+url.pathname)
    return route.abort()
   }
   const file=url.pathname==="/"?"/index.html":url.pathname+(path.extname(url.pathname)?"":".html")
   return route.fulfill({path:path.resolve("dist"+file)})
  })
  const locate=s=>page.locator(s)
  const tap=s=>locate(s).tap()
  await page.clock.install()
  await page.goto(origin+"/")
  await page.waitForFunction(()=>sessionStorage.getItem("scandica-ullared"))
  assert.equal(await locate(".visit-popup").count(),0)
  assert.deepEqual(await locate(".card1 .model-dimensions dt").allTextContents(),["Yta","Bredd","Djup","Höjd"])
  assert.deepEqual(await locate(".card1 .model-dimensions dd").allTextContents(),["7,36 m²","3,20 m","2,30 m","2,50 m"])
  assert.deepEqual(await locate(".card2 .model-dimensions dd").allTextContents(),["4,60 m²","2,30 m","2,00 m","2,50 m"])
  assert.deepEqual(await locate(".card3 .model-dimensions dd").allTextContents(),["4,00 m²","2,00 m","2,00 m","2,50 m"])
  assert.equal(await locate(".model-card s,.saved-badge").count(),0)
  assert.doesNotMatch(await locate("body").innerText(),/vintererbjudande|vinterpris|rabatt|överstruket pris/i)
  assert.deepEqual(await amounts(locate(".model-card strong")),[119000,89000,79000])
  await tap(".collection .switcher button:nth-child(2)")
  assert.deepEqual(await amounts(locate(".model-card strong")),[123000,93000,83000])
  await tap(".header-quote")
  assert.deepEqual(await locate(".quick-models strong").allTextContents(),["Bastu 1","Bastu 2","Bastu 3"])
  await page.clock.fastForward(15500)
  assert.equal(await locate(".visit-popup").count(),0)
  for(const [index,base] of [119000,89000,79000].entries()){
   await tap(".quick-models button:nth-child("+(index+1)+")")
   for(const [i,add] of [0,4000].entries()){
    await tap(".quick-config .switcher button:nth-child("+(i+1)+")")
    for(const wood of [true,false]){
     await tap(".quick-config .heating button:"+(wood?"last":"first")+"-child")
     assert.deepEqual(await amounts(locate(".quick-total strong")),[base+add+(wood?12500:0)])
    }
   }
  }
  await tap(".inquiry .close")
  await locate(".visit-popup").waitFor()
  await tap(".popup-close")
  await locate(".visit-tab").waitFor()
  await page.clock.fastForward(30000)
  assert.equal(await locate(".visit-popup").count(),0)
  await tap(".visit-tab")
  await tap(".visit-popup a")
  assert.equal(new URL(page.url()).hash,"#visning")
  await tap(".model-actions button")
  assert.deepEqual(await locate(".comparison h3").allTextContents(),["Bastu 1","Bastu 2","Bastu 3"])
  assert.deepEqual(await amounts(locate(".comparison .compare-row strong")),[119000,89000,79000,123000,93000,83000])
  await tap(".comparison .close")
  await tap(".model-actions a")
  assert.equal(new URL(page.url()).hash,"#visning")
  const destination=await locate(".visit-invitation a").getAttribute("href")
  assert.equal(new URL(destination).searchParams.get("destination"),"Skattagårdsvägen 8, 311 60 Ullared, Sverige")
  await tap(".card1")
  await locate(".config .switcher button:nth-child(2)[aria-pressed=true]").waitFor()
  const visit=await locate(".visit-button").boundingBox()
  const call=await locate(".ask-us").boundingBox()
  assert.ok(visit.x+visit.width<=call.x && visit.y===call.y)
  await tap(".visit-button")
  await page.waitForFunction(()=>document.querySelector(".visit-map img")?.naturalWidth>0)
  assert.equal(await locate(".visit-dialog .map-route").getAttribute("href"),destination)
  assert.equal(await locate(".visit-tab").isVisible(),false)
  await tap(".visit-dialog .close")
  await tap(".visit-tab")
  await tap(".visit-popup button.pill")
  await locate(".visit-dialog").waitFor()
  await tap(".visit-dialog .close")
  assert.deepEqual(await amounts(locate(".config .selection-price strong")),[123000,123000])
  assert.deepEqual(await amounts(locate(".heating button:last-child small")),[12500])
  await tap(".heating button:last-child")
  assert.deepEqual(await amounts(locate(".config .selection-price strong")),[135500,135500])
  assert.match(page.url(),/varme=ved/)
  assert.deepEqual(await amounts(locate(".others b")),[105500,95500])
  await tap(".accessories summary")
  await tap('button[aria-label*="Öka antal – Dubbelt"]')
  await tap(".accessories summary")
  assert.deepEqual(await amounts(locate(".config .selection-price strong")),[137200,137200])
  await tap(".full-button")
  await locate(".inquiry").waitFor()
  assert.deepEqual(await amounts(locate(".inquiry .selection-price strong")),[137200])
  assert.deepEqual(await amounts(locate(".quote-lines p span:last-child")),[12500,1700])
  assert.equal(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),true)
  await tap(".inquiry .close")
  await tap(".heating button:first-child")
  assert.deepEqual(await amounts(locate(".config .selection-price strong")),[124700,124700])
  // Kontrollera sparade offerter från olika perioder och en ny med vedkamin.
  for(const price of [104880,114000,135500]){
   const fire=price===135500
   const configuration=fire?{woodSurcharge:12500,items:[],brown:false}:null
   const offer={id:"SS-000000000001",model:1,metal:true,price,fire,configuration,extra:1700,shipping:1600,expires:"2099-12-31",name:"Exempel",email:"test@example.test"}
   await page.route(origin+"/api/butik",route=>{
    assert.equal(route.request().postDataJSON().action,"view")
    return route.fulfill({json:{offer}})
   },{times:1})
   await page.goto(origin+"/offert#test-"+price)
   await locate("input[type=email]").fill(offer.email)
   await tap(".shopform button")
   await locate(".invoice").waitFor()
   assert.deepEqual(await amounts(locate(".invoice p:last-child strong:last-child")),[price+3300])
   assert.equal(await locate(".invoice s").count(),0)
   assert.equal(await locate(".invoice small").count(),fire?1:0)
   assert.equal(await locate(".visit-tab,.visit-popup").count(),0)
  }
  assert.deepEqual(errors,[])
  console.log(engine.name(),device,"OK – priser, jämförelse, karta, popup, tillval och offert.")
 }finally{await browser.close()}
}
async function run(){
 await test(webkit,"iPhone 13",webkit.executablePath())
 await test(chromium,"Pixel 7",process.env.CHROMIUM_PATH)
}
run().catch(error=>{console.error(error);process.exitCode=1})
