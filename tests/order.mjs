import {build} from "esbuild"
import assert from "node:assert/strict"
import {readFileSync,mkdirSync,readdirSync} from "node:fs"
import {DatabaseSync} from "node:sqlite"
import {drizzle} from "drizzle-orm/sqlite-proxy"
mkdirSync("work",{recursive:true})
await build({entryPoints:["lib/saunas.ts"],bundle:true,format:"esm",outfile:"work/catalogue.mjs"})
const page=await import("../work/catalogue.mjs")
const {models,gallery,cover,productUrl,specs,cost,woodSupplement,money}=page
await build({entryPoints:["lib/shop.ts"],bundle:true,format:"esm",outfile:"work/shop.mjs"})
const {receipt,total,priceLabels}=await import("../work/shop.mjs")
const memory=new DatabaseSync(":memory:")
for(const sql of readdirSync("drizzle").filter(f=>f.endsWith(".sql")).sort())memory.exec(readFileSync("drizzle/"+sql,"utf8"))
const outbox=[],pending=[]
global.runLater=p=>pending.push(p)
const adminKey=crypto.randomUUID().replaceAll("-","")+crypto.randomUUID().replaceAll("-","")
const config=JSON.parse(readFileSync("wrangler.jsonc","utf8"))
const sender="offert@scandicasauna.se",recipient="info@scandica.se"
assert.equal(config.vars.SCANDICA_MAIL_FROM,sender)
assert.deepEqual(config.send_email,[{name:"EMAIL",destination_address:recipient,allowed_sender_addresses:[sender]}])
const success={messageId:"mock-receipt"}
const mailError=code=>Object.assign(new Error("Hidden "+adminKey),{code})
let nextResponse=success
const mockEmail={async send(message){
  outbox.push(message)
  if(nextResponse instanceof Error)throw nextResponse
  return nextResponse
}}
global.testEnv={SAUNA_ADMIN_KEY:adminKey,EMAIL:mockEmail,SCANDICA_MAIL_FROM:sender}
let externalCalls=0
global.fetch=async ()=>{externalCalls++;throw Error("No external HTTP allowed")}
global.dbStub=drizzle(async (q,args,method)=>{
 const stm=memory.prepare(q)
 if(method==="run"){stm.run(...args);return {rows:[]}}
 stm.setReturnArrays(true)
 return {rows:stm.all(...args)}
})
await build({entryPoints:["app/api/butik/route.ts"],platform:"node",bundle:true,format:"esm",outfile:"work/mocked.mjs",
plugins:[{name:"test-db",setup(b){b.onResolve({filter:/^(cloudflare:workers|@\/db)$/},arg=>({path:arg.path,namespace:"test"}))
b.onLoad({filter:/.*/,namespace:"test"},()=>({contents:"export const waitUntil=global.runLater; export const env=global.testEnv;export const getDb=()=>global.dbStub"}))}}]})
const {POST}=await import("../work/mocked.mjs")
let cookie=""
const post=async (body,headers={})=>POST(new Request("https://example.test/api/butik",{method:"POST",body:JSON.stringify(body),headers:{"Content-Type":"application/json","Origin":"https://example.test",...headers}}))
const call=async (body,status=200)=>{
 const result=await post(body,cookie?{Cookie:cookie}:{})
 await Promise.all(pending.splice(0))
 const data=await result.json()
 assert.equal(result.status,status,body.action+" "+JSON.stringify(data).slice(0,200))
 return data
}
const email="test@example.com",name="Test Kund"
// Test the real owner auth even though D1 and outbound mail are simulated.
await call({action:"inbox"},403)
const login={action:"login",key:adminKey}
assert.deepEqual(await call({action:"session"}),{authenticated:false})
assert.equal((await post({action:"inbox"},{"oai-authenticated-user-id":"admin","oai-authenticated-user-email":"owner@example.test"})).status,403)
assert.equal((await post(login,{Origin:"https://another.test"})).status,403)
for(const key of ["", "incorrect", "a".repeat(64)]){
 const rejected=await post({action:"login",key})
 assert.equal(rejected.status,403)
 assert.equal(rejected.headers.get("set-cookie"),null)
}
for(const key of [undefined, "", "incorrect"]){
 global.testEnv.SAUNA_ADMIN_KEY=key
 await call(login,403)
}
global.testEnv.SAUNA_ADMIN_KEY=adminKey
const authenticated=await post(login)
assert.equal(authenticated.status,200)
assert.deepEqual(await authenticated.json(),{ok:true})
assert.match(authenticated.headers.get("cache-control"),/no-store/)
const setCookie=authenticated.headers.get("set-cookie")
assert.ok(!setCookie.includes(adminKey))
assert.match(setCookie,/^__Host-scandica_seller=/)
for(const flag of ["HttpOnly","Secure","Path=/","SameSite=Lax","Max-Age=28800"])assert.ok(setCookie.split("; ").includes(flag))
const seller=setCookie.split(";")[0]
const second=(await post(login)).headers.get("set-cookie").split(";")[0]
assert.notEqual(seller,second)
cookie=seller
assert.deepEqual(await call({action:"session"}),{authenticated:true})
await call({action:"inbox"})
for(const key of ["b".repeat(64),undefined]){
 global.testEnv.SAUNA_ADMIN_KEY=key
 await call({action:"inbox"},403)
}
global.testEnv.SAUNA_ADMIN_KEY=adminKey
const now=Date.now
try{
 Date.now=()=>now()+28801*1000
 assert.deepEqual(await call({action:"session"}),{authenticated:false})
 await call({action:"inbox"},403)
}finally{Date.now=now}
for(cookie of [seller+"; "+seller,seller.slice(0,-1)+(seller.endsWith("0")?"1":"0"),"some_"+seller,"__Host-scandica_seller="+adminKey]){
 await call({action:"inbox"},403)
 await call({action:"mailTest"},403)
}
const logout=await post({action:"logout"},{Cookie:seller})
assert.equal(logout.status,200)
assert.match(logout.headers.get("set-cookie"),/^__Host-scandica_seller=;.*Max-Age=0$/)
cookie=""
await call({action:"inbox"},403)
console.log("Pass: required seller secret, signed sessions, revocation on key rotation, expiry and cookie deletion.")
const lead={action:"request",email,name,message:"test",phone:"0700000000",zip:"123 45",model:1,metal:false,fire:false,key:crypto.randomUUID()}
await call({...lead,model:4},400)
await call({...lead,zip:"123"},400)
await call({action:"mailTest"},403)
assert.equal(outbox.length,0)
assert.equal(woodSupplement,12500)
assert.equal(page.winterDiscount,8)
assert.deepEqual(models.map(m=>m.base),[119000,89000,79000])
assert.deepEqual(models.map(page.saving),[9520,7120,6320])
for(const [model,base,steel] of [[1,109480,113480],[2,81880,85880],[3,72680,76680]])for(const metal of [false,true])for(const fire of [true,false]){
 const expected=(metal?steel:base)+(fire?12500:0)
 assert.equal(cost(models[model-1],metal),metal?steel:base)
 assert.equal(cost(models[model-1],metal,fire),expected)
 const test={...lead,model,metal,fire,key:crypto.randomUUID(),price:1,woodSurcharge:1,configuration:{woodSurcharge:1},email:"test"+model+"@example.com"}
 const one=await call(test,201)
 assert.equal((await call(test)).id,one.id)
 cookie=seller
 const row=(await call({action:"inbox"})).orders.find(o=>o.id===one.id)
 assert.equal(row.price,expected)
 assert.equal(fire,row.fire);assert.equal(metal,row.metal)
 assert.equal(row.extra,0);assert.deepEqual(row.configuration.items,[])
 assert.equal(row.configuration.woodSurcharge,fire?12500:undefined)
 assert.equal(row.mailStatus,"accepted")
 const messages=outbox.filter(m=>m.subject.includes(one.id))
 assert.equal(messages.length,1)
 const [msg]=messages
 assert.deepEqual(msg.from,{name:"Scandica Sauna",email:sender})
 assert.equal(msg.to,recipient)
 assert.ok(msg.text.includes("Scandica Bastu "+model))
 assert.ok(msg.text.includes(money(expected)+" inkl. moms"))
 assert.equal(msg.text.includes(money(12500)+" för vedkamin med skorstenspaket"),fire)
 assert.ok(msg.text.includes("https://example.test/administration#"+one.id))
 for(const v of [test.email,name,lead.phone,lead.zip,test.key,adminKey])assert.ok(!JSON.stringify(msg).includes(v))
 cookie=""
}
assert.equal(outbox.length,12)
nextResponse=mailError("E_RECIPIENT_PLAN_RESTRICTED")
const {id}=await call(lead,201)
await call({action:"mailRetry",id},403)
cookie=seller
assert.equal((await call({action:"inbox"})).orders.find(o=>o.id===id).mailStatus,"failed")
nextResponse=success
assert.equal((await call({action:"mailRetry",id})).status,"accepted")
await call({action:"mailRetry",id},409)
cookie=""
const quote={action:"quote",id,previous:null,shipping:1600,returns:2900,extra:400,terms:"Endast test av pris och villkor.",expires:"2030-10-10"}
await call(quote,403)
cookie=seller
await call({...quote,expires:"2020-04-04"},400)
const first=(await call(quote)).offer
await call(quote,409)
const newer=(await call({...quote,previous:first.secret})).offer
cookie=""
await call({action:"view",secret:first.secret,email},404)
const view={action:"view",secret:newer.secret,email}
await call({...view,email:"example@example.com"},404)
const access=(await call(view)).offer
assert.deepEqual(Object.keys(access).sort(),["id","model","metal","fire","configuration","price","name","phone","email","zip","address","terms","extra","shipping","returns","expires","bought"].sort())
assert.equal(access.price,109480)
assert.equal(total(access),111480)
const buy={...view,action:"accept",amount:111480,confirmed:true,address:"Testvägen 1, Teststad"}
await call({...buy,confirmed:false},400)
await call({...buy,amount:112000},409)
const order=(await call(buy)).offer
assert(order.bought)
assert.equal((await call({...buy,address:"Testvägen 2, Teststad"})).offer.address,buy.address)
cookie=seller
await call({...quote,previous:newer.secret},409)
cookie=""
await call({action:"withdraw",ref:id,email,name},201)
cookie=seller
const final=await call({action:"inbox"})
assert.equal(final.notices[0].ref,id)
assert.equal(final.orders.length,13)
assert.equal(outbox.length,14)
console.log("Pass: mail delivery with test double, 12 configurations, server pricing vs published amounts, input validation, access controls, duplicate requests, quote revision and expiry, price verification, repeat checkout, order integrity, withdrawal.")

// Simulera en förfrågan som sparades före vinterkampanjen.
cookie=""
const previousRequest=await call({...lead,key:crypto.randomUUID()},201)
memory.prepare("UPDATE forfragningar SET grundpris_sek=? WHERE referens=?").run(110000,previousRequest.id)
cookie=seller
const previousQuote=(await call({...quote,id:previousRequest.id})).offer
assert.equal(previousQuote.price,110000)
cookie=""
const priorOffer={...buy,secret:previousQuote.secret}
assert.equal((await call({...priorOffer,action:"view"})).offer.price,110000)
await call(priorOffer,409)
const previousOrder=(await call({...priorOffer,amount:112000})).offer
assert.ok(previousOrder.bought)
assert.equal(previousOrder.price,110000)
console.log("Pass: a pre-campaign quote and order keep the original price.")

// Äldre vedofferter hade ett manuellt kaminpris i tillvalen, även under kampanjen.
const legacy=await call({...lead,key:crypto.randomUUID(),fire:true},201)
memory.prepare("UPDATE forfragningar SET grundpris_sek=?, utforande=? WHERE referens=?").run(101200,JSON.stringify({brown:false,items:[]}),legacy.id)
cookie=seller
const legacyQuote=(await call({...quote,id:legacy.id,extra:14600})).offer
assert.equal(priceLabels(legacyQuote).extras,"Tillval och värmekälla")
assert.equal(priceLabels(legacyQuote).included,"")
cookie=""
const legacyOrder=(await call({...buy,secret:legacyQuote.secret,amount:117400})).offer
assert.ok(legacyOrder.bought)
assert.ok(receipt(legacyOrder).includes("Tillval och värmekälla "+money(14600)))
assert.ok(!receipt(legacyOrder).includes(money(12500)))
console.log("Pass: legacy wood orders preserve their original price and manually quoted extras.")

for(const counts of [{outdoor:-1},{outlet:1.5},{outlet:-1},{outlet:100},{led:2},{oval:0.1},{stones:3},{custom:1}]){
 await call({...lead,key:crypto.randomUUID(),counts},400)
}
for(const model of [1,2,3])for(const [qty,lights] of [[0,0],[1,0],[2,1],[3,4]]){
 const pricing={...lead,model,email:"outlet"+model+"@example.com",key:crypto.randomUUID(),counts:{outlet:qty,outdoor:lights},extra:1}
 const request=await call(pricing,201)
 cookie=seller
 const row=(await call({action:"inbox"})).orders.find(o=>o.id===request.id)
 assert.equal(row.extra,qty*1700+lights*850)
 assert.equal(row.configuration.items.length,Number(qty>0)+Number(lights>0))
 if(qty){
  const outlet=row.configuration.items.find(o=>o.label.includes("Dubbelt eluttag"))
  assert.equal(outlet.qty,qty)
  assert.equal(outlet.price,1700)
  assert.equal(outlet.label,"Dubbelt eluttag (plats för två stickproppar)")
 }
 if(lights){
  const light=row.configuration.items.find(o=>o.label==="Utomhusbelysning")
  assert.equal(light.price,850);assert.equal(light.qty,lights)
 }
 cookie=""
}
console.log("Pass: double outlets for all three models, no default outdoor lighting, per-unit pricing from the first light.")
const all={stones:1,lamp:1,led:1,outdoor:2,outlet:2,oval:3,straight:2,bucket:1,speaker:1,glass:1}
const extras=1500+850+1500+2*850+2*1700+1500+740+550+3500+3000
const configLead={...lead,key:crypto.randomUUID(),model:3,fire:true,brown:true,metal:true,price:1,extra:1,counts:all}
const req=await call(configLead,201)
cookie=seller
const configured=(await call({action:"inbox"})).orders.find(o=>o.id===req.id)
assert.equal(configured.extra,extras)
assert.equal(configured.price,89180)
assert.equal(configured.configuration.brown,true)
assert.equal(configured.configuration.items.length,10)
assert.equal(configured.configuration.items.find(o=>o.label==="Utomhusbelysning").qty,2)
const quoted=(await call({...quote,id:req.id,extra:extras})).offer
cookie=""
const open={action:"view",secret:quoted.secret,email}
const viewed=(await call(open)).offer
assert.deepEqual(viewed.configuration,configured.configuration)
assert.equal(viewed.message,undefined)
const woodOrder={...open,action:"accept",amount:89180+extras+1600,confirmed:true,address:"Exempelvägen 4, Uppsala"}
assert.equal(total(viewed),woodOrder.amount)
await call({...woodOrder,amount:woodOrder.amount+12500},409)
await call({...woodOrder,amount:woodOrder.amount-12500},409)
const purchased=(await call(woodOrder)).offer
assert(purchased.bought)
assert.deepEqual(purchased.configuration,configured.configuration)
assert.ok(receipt(purchased).includes("Scandica Bastu 3"))
assert.ok(receipt(purchased).includes("Bastu med vedkamin "+money(89180)))
assert.ok(receipt(purchased).includes(money(12500)+" för vedkamin med skorstenspaket"))
assert.ok(receipt(purchased).includes("Totalt inklusive moms "+money(woodOrder.amount)))
console.log("Pass: server-calculated options, validation, colour, counted accessories, wood supplement and checkout.")

const covers=new Set()
for(const m of models)for(const metal of [false,true])for(const fire of [false,true])for(const brown of [false,true])for(const night of [false,true]){
 const shots=gallery(m,metal,fire,brown,night)
 assert.match(Object.fromEntries(specs(m,metal,fire,brown)).Lavar,/sittytor i al/)
 assert.equal(shots[0].file,cover(m,metal,fire,brown,night))
 assert.ok(shots[0].file.endsWith(night?"-kvall":"-dag"))
 const lighting=shots.filter(s=>s.file==="led-bla")
 assert.equal(lighting.length,1)
 assert.ok(lighting[0].actual&&lighting[0].contain)
 assert.match(lighting[0].caption,/LED-belysning/)
 covers.add(shots[0].file)
 const url=new URL(productUrl(m.id,metal,fire,brown),"https://example.test")
 assert.equal(url.searchParams.get("fasad")==="plat",metal)
 assert.equal(url.searchParams.get("varme")==="ved",fire)
 assert.equal(url.searchParams.get("farg")==="brun",brown)
 for(const shot of shots)assert.equal(readFileSync("public/bilder/"+shot.file+".webp").subarray(8,12).toString(),"WEBP")
}
assert.equal(covers.size,48)
for(const stem of ["christer","forrum","portrait-forrum","ett-vinter",...models.flatMap(m=>["portrait-"+m.id,"portrait-"+m.id+"-ved"])]){
 assert.equal(readFileSync("public/bilder/"+stem+".webp").subarray(8,12).toString(),"WEBP")
}
console.log("Pass: unique and available photos in all 24 configurations by day and evening and matching URLs.")

assert.equal(page.call,"tel:+46706388622")
assert.equal(page.phone,"+46 70 638 86 22")
assert.equal(page.phone.replaceAll(" ",""),page.call.slice(4))
for(const bad of [{phone:"1234567abcdef"},{phone:"-----   "},{name:"A"},{message:"a".repeat(1401)},{website:"example.org"},{email:"missing-at"}]){
 await call({...lead,key:crypto.randomUUID(),...bad},400)
}
const url="https://example.test/api/butik"
const raw=async (body,status,headers={})=>{
 const result=await POST(new Request(url,{method:"POST",body,headers:{"Content-Type":"application/json; charset=utf-8",...headers}}))
 assert.equal(result.status,status)
 assert.match(result.headers.get("cache-control"),/no-store/)
 assert.equal(result.headers.get("x-content-type-options"),"nosniff")
}
const valid=JSON.stringify(lead)
await raw(valid,403,{"Sec-Fetch-Site":"cross-site"})
await raw(valid,403,{"Sec-Fetch-Site":"same-site"})
await raw(valid,403,{Origin:"https://another.test"})
await raw(valid,403,{"Content-Type":"application/jsonp"})
await raw(valid,413,{"Content-Length":"24001"})
await raw(JSON.stringify({msg:"ä".repeat(12100)}),413)
await raw("{",400)
await raw(valid,200,{"Sec-Fetch-Site":"same-origin",Origin:"https://example.test"})
await build({entryPoints:["lib/shop-http.ts"],bundle:true,format:"esm",outfile:"work/http.mjs"})
const {privatePage,checkWrite}=await import("../work/http.mjs")
for(const path of ["/administration","/offert","/angra","/api/butik"]){
 const result=privatePage(new Request(new URL(path,url)),new Response("Test",{headers:{"Content-Type":"text/html"}}))
 assert.match(result.headers.get("cache-control"),/no-store/)
 assert.match(result.headers.get("content-security-policy"),/frame-ancestors/)
 assert.equal(result.headers.get("referrer-policy"),"no-referrer")
 assert.equal(await result.text(),"Test")
}
assert.equal(checkWrite(new Request("https://example.test/",{method:"POST"})).status,405)
assert.equal(checkWrite(new Request(url,{method:"POST",headers:{"Content-Type":"application/json","Next-Action":"test"}})).status,403)
console.log("Pass: international phone links, owner identity, restricted data, origin, content, length, error and privacy checks.")
const failed={...configLead,key:crypto.randomUUID(),email:"mail-test@example.test"}
nextResponse=Error("notification service unreachable")
const saved=await call(failed,201)
assert.equal((await call(failed)).id,saved.id)
cookie=seller
const savedRow=(await call({action:"inbox"})).orders.find(o=>o.id===saved.id)
assert.equal(savedRow.mailStatus,"unknown")
assert.equal(savedRow.configuration.brown,true)
assert.equal(savedRow.phone,lead.phone)
nextResponse=success
assert.equal((await call({action:"mailRetry",id:saved.id})).status,"accepted")
assert.match(outbox.at(-1).text,/Brunt trä/)
assert.equal((await call({action:"mailTest",to:"other@example.test",from:"other@example.test",subject:"override"})).status,"accepted")
assert.equal(outbox.at(-1).to,recipient)
assert.equal(outbox.at(-1).from.email,sender)
assert.match(outbox.at(-1).text,/test från säljarpanelen/)
assert.ok(!JSON.stringify(outbox.at(-1)).includes(adminKey))
const beforeConfig=outbox.length
for(const field of ["EMAIL","SCANDICA_MAIL_FROM"]){
 const value=global.testEnv[field]
 delete global.testEnv[field]
 assert.deepEqual(await call({action:"mailTest"}),{status:"failed",reason:"configuration"})
 global.testEnv[field]=value
}
assert.equal(outbox.length,beforeConfig)
const cases=[
 [mailError("E_SENDER_DOMAIN_NOT_CONFIGURED"),{status:"failed",reason:"sender"}],
 [mailError("E_SENDER_NOT_VERIFIED"),{status:"failed",reason:"sender"}],
 [mailError("E_EMAIL_SENDING_NOT_READY"),{status:"failed",reason:"pending"}],
 [mailError("E_RECIPIENT_NOT_ALLOWED"),{status:"failed",reason:"recipient"}],
 [mailError("E_RECIPIENT_PLAN_RESTRICTED"),{status:"failed",reason:"recipient"}],
 [mailError("E_RECIPIENT_SUPPRESSED"),{status:"failed",reason:"blocked"}],
 [mailError("E_DELIVERY_FAILED"),{status:"failed",reason:"delivery"}],
 [mailError("E_RATE_LIMIT_EXCEEDED"),{status:"failed",reason:"rate"}],
 [mailError("E_INTERNAL_SERVER_ERROR"),{status:"unknown",reason:"service"}],
 [{messageId:""},{status:"unknown"}],
 [{},{status:"unknown"}],
 [mailError("OTHER"),{status:"unknown"}]
]
const count=(await call({action:"inbox"})).orders.length
for(const [response,expected] of cases){
  nextResponse=response
  const sent=outbox.length
  assert.deepEqual(await call({action:"mailTest"}),expected)
  assert.equal(outbox.length,sent+1)
}
assert.equal((await call({action:"inbox"})).orders.length,count)
nextResponse=success
console.log("Pass: Cloudflare sender and recipient, one send per test, private seller diagnostics and no test orders.")
const old=(await call({...quote,id:saved.id})).offer
memory.prepare("UPDATE forfragningar SET giltig_till=? WHERE referens=?").run("2020-01-01",saved.id)
cookie=""
await call({...buy,email:failed.email,secret:old.secret,amount:old.price+old.extra+old.shipping},409)
const a={...lead,email:"limit@example.test",key:crypto.randomUUID()}
const before=outbox.length
const concurrent=await Promise.all([201,200].map(status=>call(a,status)))
assert.equal(concurrent[0].id,concurrent[1].id)
assert.equal(outbox.length,before+1)
for(let i=1;i<10;i++)await call({...a,key:crypto.randomUUID()},201)
await call({...a,key:crypto.randomUUID()},429)
assert.equal((await call(a)).id,concurrent[0].id)
const cancellation={action:"withdraw",ref:id,email:a.email,name}
for(let i=0;i<10;i++)await call(cancellation,201)
await call(cancellation,429)
console.log("Pass: saved on mail outage, recovery, expired order refusal, double-submit protection and request limits. No external emails.")
assert.equal(externalCalls,0)
