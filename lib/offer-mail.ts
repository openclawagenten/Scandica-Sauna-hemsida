import {env} from "cloudflare:workers"
import type {Inquiry} from "@/db/schema"
import {priceLabels} from "@/lib/shop"
import {modelName,heatName,finishName,colourName,money,mail} from "@/lib/saunas"

export type MailItem=Pick<Inquiry,"id"|"model"|"metal"|"fire"|"price"|"configuration">
export type MailReport={
  status:Exclude<Inquiry["mailStatus"],null|"sending">
  reason?:"configuration"|"sender"|"recipient"|"pending"|"blocked"|"delivery"|"rate"|"service"|"invalid"
}

// Hämta endast butikens fasta uppgifter. Inga kundfält eller offertnycklar.
function notice(origin:string,item?:MailItem) {
  const panel=origin+"/administration"
  if(!item)return {
    subject:"Scandica Sauna – Test av offertaviseringar",
    text:"Det här är ett test från säljarpanelen. Ingen kund har begärt en offert.\n\n"+panel
  }
  const {sauna,included}=priceLabels(item)
  return {
    subject:"Scandica Sauna – Ny offertförfrågan · "+item.id,
    text:[
      "En ny offertförfrågan har sparats.",
      "",
      "Referens · "+item.id,
      "Bastu · "+modelName(item.model),
      "Fasad · "+finishName(item.metal)+(item.configuration?" · "+colourName(item.configuration.brown):""),
      "Värmekälla · "+heatName(item.fire),
      sauna+" · "+money(item.price)+" inkl. moms",
      ...(included?[included]:[]),
      "",
      "Öppna förfrågan i säljarpanelen för att se kontaktuppgifterna och skapa en offert.",
      panel+"#"+item.id
    ].join("\n")
  }
}

// Bara kända felkategorier visas för säljaren. Lämna aldrig ut råa felmeddelanden.
function failure(error:unknown):MailReport {
  const code=error && typeof error==="object" && "code" in error?error.code:undefined
  switch(code){
    case "E_SENDER_NOT_VERIFIED":
    case "E_SENDER_DOMAIN_NOT_CONFIGURED":
    case "E_SENDER_DOMAIN_NOT_AVAILABLE":return {status:"failed",reason:"sender"}
    case "E_EMAIL_SENDING_NOT_READY":return {status:"failed",reason:"pending"}
    case "E_RECIPIENT_NOT_ALLOWED":
    case "E_RECIPIENT_PLAN_RESTRICTED":return {status:"failed",reason:"recipient"}
    case "E_ACCOUNT_SUSPENDED":
    case "E_RECIPIENT_SUPPRESSED":return {status:"failed",reason:"blocked"}
    case "E_DELIVERY_FAILED":return {status:"failed",reason:"delivery"}
    case "E_RATE_LIMIT_EXCEEDED":
    case "E_DAILY_LIMIT_EXCEEDED":return {status:"failed",reason:"rate"}
    case "E_VALIDATION_ERROR":return {status:"failed",reason:"invalid"}
    case "E_INTERNAL_SERVER_ERROR":return {status:"unknown",reason:"service"}
    default:return {status:"unknown"}
  }
}

export async function notify(origin:string,item?:MailItem):Promise<MailReport>{
  try{
    const url=new URL(origin)
    if(url.protocol!=="https:" || ["localhost","127.0.0.1","[::1]"].includes(url.hostname))return {status:"local"}
    if(!env.EMAIL || !env.SCANDICA_MAIL_FROM)return {status:"failed",reason:"configuration"}
    // Ett anrop per försök. Kundens formulär kan inte välja mottagare eller avsändare.
    const receipt=await env.EMAIL.send({
      from:{email:env.SCANDICA_MAIL_FROM,name:"Scandica Sauna"},
      to:mail,
      ...notice(url.origin,item)
    })
    return {status:typeof receipt?.messageId==="string" && receipt.messageId.trim()?"accepted":"unknown"}
  }catch(error){return failure(error)}
}
