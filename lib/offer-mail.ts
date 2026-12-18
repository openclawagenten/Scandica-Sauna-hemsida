import type {Inquiry} from "@/db/schema"
import {modelName,heatName,finishName,colourName,money} from "@/lib/saunas"

export type MailItem=Pick<Inquiry,"id"|"model"|"metal"|"fire"|"price"|"configuration">
export type Result=Exclude<Inquiry["mailStatus"],null|"sending">
const endpoint="https://formsubmit.co/ajax/info@scandica.se"

// Mejl får bara innehålla butikens egna uppgifter. Inga kundfält eller offertnycklar.
export function notice(origin:string,item?:MailItem) {
  const panel=origin+"/administration"
  const settings={_captcha:"false",_template:"table"}
  if(!item) return {
    ...settings,
    _subject:"Scandica Sauna – Test av offertaviseringar",
    Meddelande:"Det här är ett test från säljarpanelen. Ingen kund har begärt en offert.",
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
    Meddelande:"Logga in i säljarpanelen för att se kundens kontaktuppgifter och skapa en offert.",
    Säljarpanel:panel+"#"+item.id
  }
}

// Mottagaradressen är fast. Origin hämtas från Worker-anropet, aldrig från kundens formulär.
export async function notify(origin:string,item?:MailItem):Promise<Result>{
  try{
    const url=new URL(origin)
    if(url.protocol!=="https:" || url.hostname==="localhost" || url.hostname==="127.0.0.1" || url.hostname==="[::1]")return "local"
    const body=JSON.stringify(notice(url.origin,item))
    for(let i=0;i<2;i++){
      const res=await fetch(endpoint,{
        method:"POST",redirect:"manual",signal:AbortSignal.timeout(7000),
        headers:{"Content-Type":"application/json","Accept":"application/json",
          "Origin":url.origin,"Referer":url.origin+"/"},
        body
      })
      // Försök igen endast vid uttrycklig, tillfällig avvisning.
      if(i===0 && (res.status===429 || res.status===503)){
        const delay=Number(res.headers.get("Retry-After") || "2")
        if(!Number.isFinite(delay) || delay>5) return "failed"
        await res.body?.cancel()
        await new Promise(resolve=>setTimeout(resolve,Math.max(1,delay)*1000))
        continue
      }
      const result=await res.json().catch(()=>null) as {success?:unknown,message?:unknown}|null
      if(typeof result?.message==="string" && /activat|please confirm|verify (your|the) email/i.test(result.message))return "activation"
      if(!res.ok || result?.success===false || result?.success==="false")return "failed"
      if(result?.success===true || result?.success==="true")return "accepted"
      return "unknown"
    }
  }catch{
    // Ett nätfel säger ingenting om huruvida meddelandet kom fram.
    return "unknown"
  }
  return "failed"
}
