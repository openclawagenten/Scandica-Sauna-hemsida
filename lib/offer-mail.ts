import type {Inquiry} from "@/db/schema"
import {modelName,heatName,finishName,colourName,money} from "@/lib/saunas"

export type MailItem=Pick<Inquiry,"id"|"model"|"metal"|"fire"|"price"|"configuration">
export type Result=Exclude<Inquiry["mailStatus"],null|"sending">
export type MailReport={
  status:Result
  http?:number
  retryAfterSeconds?:number
  reason?:"challenge"|"rate"|"service"|"redirect"|"origin"|"forbidden"|"invalid"|"rejected"|"unexpected"|"network"
}
const endpoint="https://formsubmit.co/ajax/info@scandica.se"

// Mejl får bara innehålla butikens egna uppgifter. Inga kundfält eller offertnycklar.
export function notice(origin:string,item?:MailItem) {
  const panel=origin+"/administration"
  // Samma publika formuläradress för aktivering, test och riktiga förfrågningar.
  const settings={_url:origin+"/",_template:"table",name:"Scandica Sauna"}
  if(!item) return {
    ...settings,
    _subject:"Scandica Sauna – Test av offertaviseringar",
    message:"Det här är ett test från säljarpanelen. Ingen kund har begärt en offert.",
    Säljarpanel:panel
  }
  return {
    ...settings,
    _subject:"Scandica Sauna – Ny offertförfrågan · "+item.id,
    Referens:item.id,
    Bastu:modelName(item.model),
    Fasad:finishName(item.metal)+(item.configuration?" · "+colourName(item.configuration.brown):""),
    Värmekälla:heatName(item.fire),
    Grundpris:money(item.price)+" inkl. moms",
    message:"Logga in i säljarpanelen för att se kundens kontaktuppgifter och skapa en offert.",
    Säljarpanel:panel+"#"+item.id
  }
}

// Retry-After är en väntetid i sekunder eller ett HTTP-datum. Dela bara tidsintervallet.
function retryDelay(headers:Headers){
  const raw=headers.get("Retry-After")?.trim()
  if(!raw)return
  const numeric=/^\d+$/.test(raw)
  if(!numeric && !raw.endsWith(" GMT"))return
  const sent=Date.parse(headers.get("Date")||"")
  const delay=numeric?Number(raw):Math.ceil((Date.parse(raw)-(Number.isFinite(sent)?sent:Date.now()))/1000)
  if(Number.isSafeInteger(delay) && delay>0 && Number.isFinite(new Date(Date.now()+delay*1000).getTime()))return delay
}

// Skicka aldrig vidare mejltjänstens råsvar, länkar eller feltexter till panelen.
async function report(res:Response):Promise<MailReport>{
  const http=res.status
  const failed=(reason:MailReport["reason"]):MailReport=>({status:"failed",http,reason})
  if(res.headers.get("cf-mitigated")==="challenge")return failed("challenge")
  if(http===429)return {...failed("rate"),retryAfterSeconds:retryDelay(res.headers)}
  if(http>=500)return failed("service")
  if(http>=300 && http<400)return {status:"unknown",http,reason:"redirect"}
  const result=await res.json().catch(()=>null) as {success?:unknown,message?:unknown}|null
  const message=typeof result?.message==="string"?result.message:""
  if(/captcha|human verification|you(?:'re| are) (?:a )?human/i.test(message))return failed("challenge")
  if(/\bactivate (?:your|the|this) (?:form|email)|\bactivation (?:link|email|required)|(?:needs?|requires?) (?:an )?activation|(?:verify|confirm) (?:your|the) (?:email|form)/i.test(message))return {status:"activation",http}
  if(res.ok && (result?.success===true || result?.success==="true"))return {status:"accepted",http}
  if(/web server|referr?er|_url|form url/i.test(message))return failed("origin")
  if(/too many requests|rate limit/i.test(message))return failed("rate")
  if(http===401||http===403)return failed("forbidden")
  if(http===400||http===422)return failed("invalid")
  if(!res.ok || result?.success===false || result?.success==="false")return failed("rejected")
  return {status:"unknown",http,reason:"unexpected"}
}

// Mottagaradressen är fast. Origin hämtas från Worker-anropet, aldrig från kundens formulär.
export async function notify(origin:string,item?:MailItem):Promise<MailReport>{
  try{
    const url=new URL(origin)
    if(url.protocol!=="https:" || url.hostname==="localhost" || url.hostname==="127.0.0.1" || url.hostname==="[::1]")return {status:"local"}
    // Ett anrop per försök. Vid osäker leverans kan säljaren kontrollera inkorgen först.
    const res=await fetch(endpoint,{
      method:"POST",redirect:"manual",signal:AbortSignal.timeout(7000),
      headers:{"Content-Type":"application/json","Accept":"application/json",
        "Origin":url.origin,"Referer":url.origin+"/"},
      body:JSON.stringify(notice(url.origin,item))
    })
    return await report(res)
  }catch{
    // Ett nätfel säger ingenting om huruvida meddelandet kom fram.
    return {status:"unknown",reason:"network"}
  }
}
