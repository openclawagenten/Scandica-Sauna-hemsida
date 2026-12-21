// Local dist only. Intercept every request, including the production hostname.
const assert=require("node:assert/strict")
const path=require("node:path")
const {webkit,chromium,devices}=require("playwright")
const origin="https://scandicasauna.se"

async function test(engine,device,executablePath){
 const browser=await engine.launch({executablePath})
 try{
  const page=await browser.newPage({...devices[device],reducedMotion:"reduce",serviceWorkers:"block"})
  const hits=[],errors=[]
  page.setDefaultTimeout(5000)
  page.on("pageerror",error=>errors.push(error.message))
  await page.context().addCookies([{url:origin,name:"ignore",value:"private"}])
  await page.context().route("**/*",async route=>{
   const request=route.request(),url=new URL(request.url())
   if(url.origin!==origin){errors.push("External request");return route.abort()}
   if(url.pathname.startsWith("/api/statistik/")){
    const headers=await request.allHeaders()
    if(headers.cookie||headers.referer||request.postData()||url.search||request.method()!=="POST"
       ||headers["x-scandica-stats"]!=="1")errors.push("Unexpected payload")
    hits.push(url.pathname.slice("/api/statistik/".length))
    return route.fulfill({status:204})
   }
   if(url.pathname==="/api/butik")return route.fulfill({json:{authenticated:false}})
   const file=url.pathname==="/"?"/index.html":url.pathname+(path.extname(url.pathname)?"":".html")
   return route.fulfill({path:path.resolve("dist"+file),headers:{"Referrer-Policy":"no-referrer"}})
  })
  await page.goto(origin+"/?utm_source=google_business_profile")
  await page.keyboard.press("Tab")
  await page.keyboard.press("Tab")
  await page.evaluate(()=>document.addEventListener("click",e=>e.preventDefault(),true))
  await page.locator('a[href^="tel:"]:visible').first().click()
  await page.locator('a[href^="https://www.google.com/maps/dir/"]:visible').first().click()
  await page.goto(origin+"/bastu/scandica-sauna-1?utm_source=boendeiullared")
  await page.locator(".full-button").filter({hasText:"Begär offert"}).first().click()
  await page.locator("dialog[open]").first().waitFor()
  await page.waitForTimeout(150)
  await page.goto(origin+"/bastuguide/bastukub?utm_source=instagram")
  await page.goto(origin+"/bastu/scandica-sauna-2?utm_source=redacted")
  for(const path of ["/administration","/offert","/angra","/404"]){
   await page.goto(origin+path+"?utm_source=facebook")
   await page.keyboard.press("Tab")
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(hits.sort(),["hem/profil/visning","hem/profil/aktiv","hem/profil/telefon","hem/profil/karta",
   "bastu1/boende/visning","bastu1/boende/aktiv","bastu1/boende/offert","guide/social/visning","bastu2/ovrigt/visning"].sort())
  console.log(engine.name(),device,"OK – mätning, kategorier och privata sidor.")
 }finally{await browser.close()}
}
async function run(){
 await test(webkit,"iPhone 13",webkit.executablePath())
 await test(chromium,"Desktop Chrome",process.env.CHROMIUM_PATH)
}
run().catch(error=>{console.error(error);process.exitCode=1})
