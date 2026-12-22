import {checkWrite,readInput} from "@/lib/shop-http"
import {env,waitUntil} from "cloudflare:workers"
import {notify,type MailItem} from "@/lib/offer-mail"
import {z} from "zod"
import {and,desc,eq,gte,isNull,lt,or} from "drizzle-orm"
import {getDb} from "@/db"
import {feedback,requests,withdrawals} from "@/db/schema"
import {configuration,extrasTotal,validCounts} from "@/lib/options"
import {cost,models,woodSupplement} from "@/lib/saunas"
import {isOwner,login,logout} from "@/lib/access"
import {localDate,total} from "@/lib/shop"
import {getReport} from "@/worker/metrics"

const email=z.string().trim().email().max(220).toLowerCase()
const name=z.string().trim().min(2).max(90).regex(/^[^\n\r]+$/)
const amount=z.number().int().min(0).max(5000000)
const secret=z.string().uuid()
const schema=z.discriminatedUnion("action",[
 z.object({action:z.literal("session")}),
 z.object({
  action:z.literal("review"),key:secret,rating:z.number().int().min(1).max(5),
  headline:z.string().trim().max(120),comment:z.string().trim().max(2500),
  experienceDate:z.union([z.literal(""),z.string().date().refine(day=>day<=localDate())]),
  genuine:z.literal(true),website:z.literal("")
 }),
 z.object({action:z.literal("reviews"),before:z.number().int().positive().optional()}),
 z.object({action:z.literal("stats"),days:z.union([z.literal(1),z.literal(7),z.literal(30)])}),
 z.object({action:z.literal("login"),key:z.string()}),
 z.object({action:z.literal("logout")}),
 z.object({action:z.literal("request"),name,email,key:secret,model:z.number().int().min(1).max(3),metal:z.boolean(),fire:z.boolean(),brown:z.boolean().default(false),counts:z.record(z.string(),z.number()).default({}),message:z.string().trim().max(1400),phone:z.string().trim().regex(/^[+0-9 ()-]{7,26}$/).refine(n=>n.replace(/\D/g,"").length>=7),zip:z.string().trim().regex(/^\d{3} ?\d{2}$/).transform(p=>p.replace(" ","")),website:z.literal("").optional()}),
 z.object({action:z.literal("view"),secret,email}),
 z.object({action:z.literal("accept"),secret,email,address:z.string().trim().min(5).max(220),confirmed:z.literal(true),amount}),
 z.object({action:z.literal("withdraw"),name,email,ref:z.string().trim().min(3).max(80),website:z.literal("").optional()}),
 z.object({action:z.literal("quote"),id:z.string(),shipping:amount,extra:amount,returns:amount,terms:z.string().trim().min(20).max(3500),expires:z.string().date(),previous:z.string().uuid().nullable()}),
 z.object({action:z.literal("mailTest")}),
 z.object({action:z.literal("mailRetry"),id:z.string().regex(/^SS-[A-F0-9]{12}$/)}),
 z.object({action:z.literal("inbox")})
])
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff"}})
const error=(msg:string,status=400)=>json({error:msg},status)
const reference=(prefix:string)=>prefix+"-"+crypto.randomUUID().replaceAll("-","").slice(0,12).toUpperCase()
export async function POST(req:Request){
 const invalid=checkWrite(req)
 if(invalid)return invalid
 try{
 const body=await readInput(req)
 if(body instanceof Response)return body
 const parsed=schema.safeParse(body)
 if(!parsed.success)return error("Kontrollera alla fält och kontaktuppgifter.")
 const input=parsed.data
 if(input.action==="session")return json({authenticated:await isOwner(req.headers.get("cookie"))})
 if(input.action==="login"||input.action==="logout"){
  const session=input.action==="login"?await login(input.key):logout()
  if(!session)return error("Det gick inte att logga in.",403)
  const result=json({ok:true})
  result.headers.set("Set-Cookie",session)
  return result
 }
 if(["inbox","quote","mailTest","mailRetry","stats","reviews"].includes(input.action)&&!await isOwner(req.headers.get("cookie")))return error("Logga in som butiksägare för att fortsätta.",403)
 const db=getDb(),created=Date.now()
 if(input.action==="stats")return json(await getReport(db.$client,input.days))
 if(input.action==="review"){
  const {key,rating,headline,comment,experienceDate}=input
  if(env.REVIEW_LIMIT&&!(await env.REVIEW_LIMIT.limit({key:req.headers.get("CF-Connecting-IP")||"unknown"})).success)
   return error("För många försök. Vänta en minut och försök igen.",429)
  const [saved]=await db.insert(feedback).values({key,created,rating,headline,comment,experienceDate})
   .onConflictDoNothing({target:feedback.key}).returning({id:feedback.id})
  if(!saved){
   // A retry after a lost response must match the original submission.
   const [prior]=await db.select({id:feedback.id}).from(feedback).where(and(
    eq(feedback.key,key),eq(feedback.rating,rating),eq(feedback.headline,headline),
    eq(feedback.comment,comment),eq(feedback.experienceDate,experienceDate)
   )).limit(1)
   if(!prior)return error("Din tidigare recension har redan sparats. Ändringarna har inte skickats.",409)
  }
  return json({id:key},saved?201:200)
 }
 if(input.action==="reviews"){
  const {id,created,rating,headline,comment,experienceDate}=feedback
  const rows=await db.select({id,created,rating,headline,comment,experienceDate}).from(feedback)
   .where(input.before?lt(id,input.before):undefined).orderBy(desc(id)).limit(21)
  return json({items:rows.slice(0,20),more:rows.length>20})
 }
 const origin=new URL(req.url).origin
 async function sendAndRecord(item:MailItem){
   const report=await notify(origin,item)
   // En sen kvittens får inte skriva över resultatet av ett nyare försök.
   await db.update(requests).set({mailStatus:report.status}).where(and(
     eq(requests.id,item.id),eq(requests.mailAttempt,created),eq(requests.mailStatus,"sending")
   ))
   return report
 }
 if(input.action==="request"){
  const {name,email,phone,model,metal,fire,message,zip}=input
  if(!validCounts(input.counts))return error("Kontrollera valda tillval och antal för bastumodellen.")
  const recent=await db.select({id:requests.id,key:requests.requestKey}).from(requests).where(and(eq(requests.email,email),gte(requests.created,created-3600000))).limit(10)
  const existing=recent.find(r=>r.key===input.key)
  if(existing)return json({id:existing.id})
  if(recent.length>=10)return error("För många förfrågningar på kort tid. Försök igen senare.",429)
  const id=reference("SS")
  const config=configuration(input.brown,input.counts)
  if(fire)config.woodSurcharge=woodSupplement
  const item={id,model,metal,fire,configuration:config,extra:extrasTotal(config),price:cost(models[model-1],metal,fire)}
  const [saved]=await db.insert(requests).values({...item,requestKey:input.key,created,name,email,phone,message,zip,
    mailStatus:"sending",mailAttempt:created}).onConflictDoNothing({target:requests.requestKey}).returning({id:requests.id})
  if(!saved){
    const [prior]=await db.select({id:requests.id}).from(requests).where(and(eq(requests.requestKey,input.key),eq(requests.email,email))).limit(1)
    return prior ? json({id:prior.id}) : error("Ladda om sidan och försök igen.",409)
  }
  // Kundens kvitto gäller så fort ärendet är sparat. Mejlet körs separat.
  const background=sendAndRecord(item).catch(()=>console.warn("Kunde inte spara status för offertavisering."))
  try{waitUntil(background)}catch{await background}
  return json({id},201)
 }
 if(input.action==="withdraw"){
  const recent=await db.select({id:withdrawals.id}).from(withdrawals).where(and(eq(withdrawals.email,input.email),gte(withdrawals.created,created-3600000))).limit(10)
  if(recent.length>=10)return error("För många meddelanden. Skicka i stället din ånger till info@scandica.se.",429)
  const id=reference("A")
  await db.insert(withdrawals).values({id,created,name:input.name,ref:input.ref,email:input.email})
  return json({id,created},201)
 }
 if(input.action==="inbox"||input.action==="quote"||input.action==="mailTest"||input.action==="mailRetry"){
  if(input.action==="mailTest")return json(await notify(origin))
  if(input.action==="mailRetry"){
    const [item]=await db.update(requests).set({mailStatus:"sending",mailAttempt:created}).where(and(
      eq(requests.id,input.id),
      or(eq(requests.mailStatus,"failed"),eq(requests.mailStatus,"unknown"),eq(requests.mailStatus,"activation"),
         and(eq(requests.mailStatus,"sending"),lt(requests.mailAttempt,created-60000)))
    )).returning({id:requests.id,model:requests.model,metal:requests.metal,fire:requests.fire,configuration:requests.configuration,price:requests.price})
    if(!item)return error("Aviseringen är redan hanterad eller pågår. Uppdatera inkorgen.",409)
    return json(await sendAndRecord(item))
  }
  if(input.action==="inbox"){
   const [orders,notices]=await Promise.all([db.select().from(requests).orderBy(desc(requests.created)),db.select().from(withdrawals).orderBy(desc(withdrawals.created))])
   return json({orders,notices})
  }
  if(input.expires<localDate())return error("Giltighetsdatum har passerat.")
  const {shipping,extra,returns,terms,expires}=input
  const [offer]=await db.update(requests).set({secret:crypto.randomUUID(),shipping,extra,returns,terms,expires,sent:created}).where(and(eq(requests.id,input.id),isNull(requests.bought),input.previous?eq(requests.secret,input.previous):isNull(requests.secret))).returning()
  return offer?json({offer}):error("Förfrågan har ändrats eller är redan beställd. Uppdatera sidan.",409)
 }
 const lookup=and(eq(requests.secret,input.secret),eq(requests.email,input.email))
 let [offer]=await db.select().from(requests).where(lookup).limit(1)
 if(!offer)return error("Kontrollera offertlänken och e-postadressen.",404)
 if(input.action==="accept"&&!offer.bought){
  if(!offer.expires||offer.expires<localDate()||input.amount!==total(offer))return error("Offerten behöver uppdateras. Kontakta oss.",409)
  const [accepted]=await db.update(requests).set({bought:created,address:input.address}).where(and(lookup,isNull(requests.bought))).returning()
  if(!accepted)return error("En ändring pågår. Öppna offerten igen för att se aktuell status.",409)
  offer=accepted
 }
 // Returnera bara fälten som visas i kundens offert och kvitto.
 const {id,model,metal,fire,configuration:config,price,name,phone,email:buyerEmail,zip,address,terms,extra,shipping,returns,expires,bought}=offer
 return json({offer:{id,model,metal,fire,configuration:config,price,name,phone,email:buyerEmail,zip,address,terms,extra,shipping,returns,expires,bought}})
 }catch{return error("Vi kunde inte bekräfta att uppgifterna sparades. Försök igen.",503)}
}
