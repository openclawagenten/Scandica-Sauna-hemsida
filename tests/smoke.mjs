// Kör efter npm run build. Egen tillfällig D1, ingen inloggning i Cloudflare.
import assert from "node:assert/strict"
import {createHash, randomBytes, randomUUID} from "node:crypto"
import {readFileSync, readdirSync} from "node:fs"
import {setTimeout as delay} from "node:timers/promises"
import {build} from "esbuild"
import {Miniflare} from "miniflare"

const config = JSON.parse(readFileSync("wrangler.jsonc", "utf8"))
const assets = config.assets
const dbConfig = config.d1_databases[0]
const {outputFiles} = await build({
  entryPoints: [config.main], bundle: true, write: false, format: "esm", loader:{".html":"text"},
  target: "es2022", external: ["cloudflare:*", "node:*"],
})
const key = randomBytes(32).toString("hex")
let outbound = 0
const mf = new Miniflare({
  cf: false, telemetry: {enabled: false}, enableDevRegistry: false,
  workers: [{
    config: {
      name: config.name, compatibilityDate: config.compatibility_date,
      compatibilityFlags: config.compatibility_flags,
      manifest: {mainModule: "worker.mjs", modules: {"worker.mjs": {type: "esm", contents: outputFiles[0].text}}},
      env: {
        SAUNA_ADMIN_KEY: {type: "text", value: key},
        [dbConfig.binding]: {type: "d1", id: "smoke-test"},
        [assets.binding]: {type: "assets"},
      },
      assets: {
        directory: assets.directory, hasUserWorker: true, runWorkerFirst: assets.run_worker_first,
        htmlHandling: assets.html_handling, notFoundHandling: assets.not_found_handling,
      },
    },
    dev: {
      outboundService: {type: "fetcher", handler() { outbound++; return new Response(null, {status: 403}) }},
    },
  }],
})
const origin = "https://localhost"
let cookie = ""
async function post(input, status = 200) {
  const res = await mf.dispatchFetch(origin + "/api/butik", {
    method: "POST", headers: {origin, cookie, "content-type": "application/json"},
    body: JSON.stringify(input),
  })
  assert.equal(res.status, status, input.action + " gav HTTP " + res.status)
  assert.match(res.headers.get("cache-control"), /no-store/)
  const header = res.headers.get("set-cookie")
  if (header) cookie = header.split(";")[0]
  return res.json()
}

try {
  const db = await mf.getD1Database(dbConfig.binding)
  const folder = dbConfig.migrations_dir
  for (const file of readdirSync(folder).filter(f => f.endsWith(".sql")).sort()) {
    const sql = readFileSync(folder + "/" + file, "utf8")
    for (const statement of sql.split("--> statement-breakpoint")) {
      if (statement.trim()) await db.prepare(statement).run()
    }
  }
  const publicSite="https://scandicasauna.se"
  const formPage=await mf.dispatchFetch(publicSite+"/skriv-recension")
  assert.equal(formPage.status,200)
  assert.match(formPage.headers.get("content-type"),/text\/html/)
  assert.match(formPage.headers.get("x-robots-tag"),/noindex/)
  const rendered=await formPage.text()
  const original=readFileSync("forms/recension.html","utf8")
  const link='<a id="trustpilotLink" hidden></a>'
  assert.equal(createHash("sha256").update(original).digest("hex"),"a824d6cf76c57b90273461c0f6cfb0602a4d18842f3272c539a74cc3d68a1cc1")
  const hostScript=rendered.slice(rendered.lastIndexOf("<script>"),rendered.indexOf("</body>"))
  assert.ok(hostScript.includes('fetch("/api/butik"'))
  assert.equal(rendered.replace(link,"").replace(hostScript,""),original)
  for(const [,script] of rendered.matchAll(/<script>([\s\S]*?)<\/script>/g)){
    const digest=createHash("sha256").update(script).digest("base64")
    assert.ok(formPage.headers.get("content-security-policy").includes("'sha256-"+digest+"'"))
  }
  assert.ok(rendered.includes(link)&&rendered.indexOf(link)<rendered.indexOf("document.getElementById('trustpilotLink')"))
  assert.ok((await (await mf.dispatchFetch(publicSite+"/")).text()).includes('href="/skriv-recension"'))
  const query="?fasad=plat&varme=ved&farg=brun&utm_source=bes%C3%B6k%20i%20Ullared&x=a%2Bb&x=c"
  const variants=[
    ...["/index","/index.html","/index/","/index/index","/index/index.html"].map(p=>[p,"/"]),
    ...["/kopvillkor","/integritet","/bastuguide/bastukub","/bastu/scandica-sauna-3",
        "/offert","/angra","/administration","/404"].flatMap(path=>
      ["/",".html","/index","/index.html"].map(s=>[path+s,path])),
    ["/%6Fffert/","/offert"],["/kopvillkor%2F","/kopvillkor"],
    ["/bastu//scandica-sauna-1/","/bastu/scandica-sauna-1"],
    ["/bilder//ett-plat.webp","/bilder/ett-plat.webp"]
  ]
  for(const [path,target] of variants){
    for(const method of ["GET","HEAD"]){
      const source=method==="GET"?publicSite:"http://www.scandicasauna.se"
      const internal=["/administration","/offert","/angra"].includes(target)
      const res=await mf.dispatchFetch(source+path+query,{method,redirect:"manual"})
      assert.equal(res.status,301,method+" "+path)
      assert.equal(res.headers.get("location"),(internal?source:publicSite)+target+query,path)
      if(internal){
        assert.match(res.headers.get("cache-control"),/no-store/)
        assert.match(res.headers.get("x-robots-tag"),/noindex/)
      }
    }
  }
  for(const path of ["/404","/saknas/","/finns-inte.html","/api/saknas/"]){
    const res=await mf.dispatchFetch(publicSite+path,{redirect:"manual"})
    assert.equal(res.status,404,path)
    assert.equal(res.headers.has("location"),false,path)
    await res.text()
  }
  for(const alias of ["https://www.scandicasauna.se","http://scandicasauna.se","https://scandica-sauna.boendeiullared.workers.dev"]){
    for (const path of ["/", "/bastu/scandica-sauna-3?fasad=plat&varme=ved", "/bastuguide/bastukub", "/sitemap.xml"]) {
      const redirect=await mf.dispatchFetch(alias+path,{redirect:"manual"})
      assert.equal(redirect.status,301,alias+path)
      assert.equal(redirect.headers.get("location"),publicSite+path)
    }
  }
  for(const path of ["/","/bastuguide/bastukub","/bastu/scandica-sauna-2?varme=ved"]){
    const res=await mf.dispatchFetch(publicSite+path,{redirect:"manual"})
    assert.equal(res.status,200,path)
    assert.ok(res.headers.get("content-security-policy")?.includes("script-src 'self'"),path)
    assert.ok((await res.text()).includes('rel="canonical" href="'+publicSite+path.split("?")[0]+'"'))
  }
  for (const route of ["/", "/administration", "/offert", "/bastu/scandica-sauna-1", "/bastu/scandica-sauna-2", "/bastu/scandica-sauna-3"]) {
    const page = await mf.dispatchFetch(origin + route)
    assert.equal(page.status, 200, route)
    const html = await page.text()
    assert.ok(html.includes('data-path="' + route + '"'), route)
    assert.doesNotMatch(html, /\bSauna\s+[123]\b/i)
    assert.doesNotMatch(html, /våra\s+bastur\b/i)
    assert.ok(html.includes("Våra bastumodeller"), route)
    assert.ok(html.includes('aria-label="Scandica Sauna, startsida"'))
    const prices = ["119 000 kr", "89 000 kr", "79 000 kr"]
    const winterPrices = ["109 480 kr", "81 880 kr", "72 680 kr"]
    const text = html.replace(/\s+/g, " ")
    for (const [i, price] of prices.entries()) {
      if (route === "/" || route === "/bastu/scandica-sauna-" + (i + 1)) {
        const name = "Scandica Bastu " + (i + 1)
        if (route === "/") assert.ok(html.includes("<h3>" + name + "</h3>"))
        else {
          assert.ok(html.includes("<title>" + name + " – "))
          assert.ok(html.includes("<h1>" + name + "</h1>"))
        }
        assert.ok(text.includes("<s>" + price + "</s>"), route + " saknar grundpriset " + price)
        assert.ok(text.includes("<strong>" + winterPrices[i] + "</strong>"), route + " saknar vinterpriset " + winterPrices[i])
      }
    }
  }
  await post({action: "inbox"}, 403)
  await post({action:"stats",days:7},403)
  await post({action:"reviews"},403)
  const review={action:"review",key:randomUUID(),rating:1,headline:"Egen upplevelse",comment:"Privat test i lokal D1",experienceDate:"2026-01-03",website:"",genuine:true}
  for(const change of [{rating:0},{rating:6},{rating:2.5},{genuine:false},{headline:"x".repeat(121)},
      {comment:"x".repeat(2501)},{experienceDate:"2099-12-31"},{experienceDate:"2026-02-31"},{website:"spam"}]){
    await post({...review,...change},400)
  }
  assert.deepEqual(await post(review,201),{id:review.key})
  assert.deepEqual(await post(review),{id:review.key})
  await post({...review,rating:3},409)
  for(const rating of [2,3,4,5]){
    const key=randomUUID()
    assert.deepEqual(await post({...review,key,rating,headline:"",comment:"",experienceDate:""},201),{id:key})
  }
  assert.ok(!(await (await mf.dispatchFetch(publicSite+"/")).text()).includes(review.comment))
  await post({action:"reviews"},403)
  const eventURL=publicSite+"/api/statistik/"
  const eventHeaders={origin:publicSite,"x-scandica-stats":"1","sec-fetch-site":"same-origin"}
  async function record(path,status,changes={}){
    const r=await mf.dispatchFetch(eventURL+path,{method:"POST",headers:eventHeaders,...changes})
    assert.equal(r.status,status,path)
    assert.equal(await r.text(),"")
    assert.match(r.headers.get("cache-control"),/no-store/)
  }
  const hit="bastu1/profil/visning"
  await record(hit,405,{method:"GET"})
  await record(hit,403,{headers:{...eventHeaders,origin:"https://other.invalid"}})
  await record(hit,403,{headers:{...eventHeaders,"sec-fetch-site":"cross-site"}})
  await record(hit,403,{body:"ignore"})
  await record("administration/profil/visning",404)
  await record(hit+"?x=1",404)
  await record(hit,204)
  await record(hit,204,{headers:{...eventHeaders,origin:"null"}})
  await record("hem/boende/offert",204)
  const email = "testkund@example.test"
  const {id} = await post({
    action: "request", key: randomUUID(), model: 1, metal: false, fire: true,
    counts: {outlet: 1}, name: "Test Kund", email, phone: "0700000000",
    zip: "123 45", message: "Fiktiv förfrågan i lokal testmiljö",
  }, 201)
  assert.match(id, /^SS-[A-F0-9]{12}$/)
  await post({action: "login", key})
  assert.equal((await post({action: "session"})).authenticated, true)
  const feedback=await post({action:"reviews"})
  assert.deepEqual(feedback.items.map(r=>r.rating),[5,4,3,2,1])
  assert.equal(feedback.more,false)
  assert.equal(feedback.items.at(-1).comment,review.comment)
  assert.equal(feedback.items.at(-1).key,undefined)
  const older=await post({action:"reviews",before:feedback.items[2].id})
  assert.deepEqual(older.items.map(r=>r.rating),[2,1])
  await post({action:"stats",days:365},400)
  for(const days of [1,7,30]){
    const report=await post({action:"stats",days})
    assert.equal(Date.parse(report.through)-Date.parse(report.from),(days-1)*86400000)
    assert.deepEqual(report.rows,[
      {page:"bastu1",source:"profil",event:"visning",n:2},
      {page:"hem",source:"boende",event:"offert",n:1}
    ])
    assert.deepEqual(report.leads,[{model:1,n:1}])
  }
  let {orders} = await post({action: "inbox"})
  // waitUntil uppdaterar status efter att kunden redan fått sin referens.
  for (let i = 0; i < 20 && orders[0]?.mailStatus === "sending"; i++) {
    await delay(50)
    orders = (await post({action: "inbox"})).orders
  }
  assert.equal(orders.length, 1)
  assert.equal(orders[0].id, id)
  assert.equal(orders[0].price, 121980)
  assert.equal(orders[0].configuration.woodSurcharge, 12500)
  assert.equal(orders[0].extra, 1700)
  assert.equal(orders[0].mailStatus, "local")
  const {offer} = await post({
    action: "quote", id, previous: null, shipping: 1600, returns: 2900, extra: 1700,
    terms: "Test av offert i lokal testmiljö.", expires: "2099-12-31",
  })
  await post({action: "logout"})
  await post({action: "inbox"}, 403)
  await post({action:"reviews"},403)
  const customer = await post({action: "view", email, secret: offer.secret})
  assert.equal(customer.offer.id, id)
  assert.equal(customer.offer.shipping, 1600)
  assert.equal(customer.offer.price + customer.offer.extra + customer.offer.shipping, 125280)
  assert.equal(outbound, 0)
  console.log("OK – lokala sidor, D1, inloggning, offertförfrågan och kundoffert. Inga externa anrop.")
} finally {
  await mf.dispose()
}
