import {selectedOptions} from "./options"
import type {Inquiry} from "@/db/schema"
import {modelName,money,finishName,heatName,colourName,phone,mail} from "./saunas"
export async function send(data:Record<string,unknown>){
 const result=await fetch("/api/butik",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),cache:"no-store"})
 if(!result.headers.get('content-type')?.includes('application/json'))throw Error("Tjänsten är inte tillgänglig just nu.")
 const message=await result.json() as {error?:string,id:string,offer:Inquiry,created:number}
 if(!result.ok)throw Error(message.error||"Uppgifterna kunde inte sparas.")
 if(data.action==="request"&&!/^SS-[A-F0-9]{12}$/.test(message.id))throw Error("Vi kunde inte bekräfta att din förfrågan sparats. Försök igen.")
 return message
}
export function localDate(n=Date.now()){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Stockholm",year:"numeric",month:"2-digit",day:"2-digit"}).format(n)}
export function time(n:number){return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Stockholm",dateStyle:"short",timeStyle:"medium"}).format(n)}
export const total=(a:Inquiry)=>a.price+(a.extra??0)+(a.shipping??0)
export function priceLabels(a:Pick<Inquiry,"fire"|"configuration">){
 const wood=a.configuration?.woodSurcharge
 const legacyWood=a.fire&&wood===undefined
 return {
  legacyWood,
  sauna:wood?"Bastu med vedkamin":"Grundpris",
  extras:legacyWood?"Tillval och värmekälla":"Tillval",
  included:wood?"Tillägget på "+money(wood)+" för vedkamin med skorstenspaket ingår i bastupriset.":""
 }
}
export const describe=(a:Inquiry)=>modelName(a.model)+" · "+finishName(a.metal)+(a.configuration?" · "+colourName(a.configuration.brown):"")+" · "+heatName(a.fire)
export const contactLine="Scandica Sauna · "+phone+" · "+mail
export const purchaseInfo=[

 ["Pris och betalning","Priserna anges i svenska kronor inklusive moms. Offerten anger den valda bastun, tillval, frakt och totalsumma. Förfrågan är kostnadsfri. Granska uppgifter, villkor och pris i offerten. Vid fel kan du kontakta oss för en ny offert. Beställningen blir bindande när du väljer knappen för beställning med betalningsskyldighet. Betalning sker enligt offertens villkor, separat från webbplatsen."],
 ["Leverans","Leverans sker i Sverige enligt din offert. Kontrollera att underlaget är förberett och att platsen är tillgänglig. Arbete på tomten, kranlyft och installation ingår bara om det uttryckligen står i offerten. Meddela oss snarast om du upptäcker en transportskada."],
 ["Ångerrätt och retur","Som konsument kan du ångra köpet inom 14 dagar från dagen efter att du tagit emot bastun. Använd Ångra köp på sidan, skicka e-post eller brev till oss, eller använd formuläret nedan. Ange namn, beställning och att du vill ångra köpet. Kontakta oss om returtransporten. Skicka tillbaka varan inom 14 dagar från ditt meddelande. Du står för den direkta returfrakten enligt beloppet i offerten. Bastun kan inte returneras med vanlig post."],
 ["Återbetalning","Vid ånger återbetalar vi med samma betalningssätt inom 14 dagar från ditt meddelande, inklusive kostnaden för standardleverans. Vi får vänta tills vi fått tillbaka varan eller du visat att den har skickats, om vi inte har erbjudit oss att hämta den. Du kan bli skyldig att ersätta värdeminskning om du hanterat varan mer än vad som krävs för att bedöma egenskaper och funktion."],
 ["Reklamation och tvist","Vid fel, kontakta oss med ordernummer och beskrivning. Som konsument har du tre års reklamationsrätt enligt konsumentköplagen. Reklamera inom skälig tid. Två månader från att felet upptäcktes är alltid i tid. Om vi inte kommer överens kan du vända dig till Allmänna reklamationsnämnden, Box 174, 101 23 Stockholm, www.arn.se, eller till allmän domstol."],
 ["Ångerblankett","Till Scandica Sauna, "+mail+".\nJag/vi meddelar härmed att jag/vi frånträder avtalet om köp av följande vara: __________\nBeställd den: __________  Mottagen den: __________\nNamn: __________  Adress: __________\nDatum: __________  Underskrift (endast på papper): __________"]
]
export function receipt(a:Inquiry){
 const {sauna,extras,included}=priceLabels(a)
 return ["SCANDICA SAUNA",a.bought?"Beställningsbekräftelse "+time(a.bought):"Offert giltig till "+a.expires,"Referens "+a.id,a.name,a.email,a.phone,a.address?a.address+" · "+a.zip:"Leverans till "+a.zip,"1 st "+describe(a),
  sauna+" "+money(a.price),...(included?[included]:[]),...(a.configuration?.items.length?["Valda tillbehör\n"+selectedOptions(a.configuration)]:[]),
  extras+" "+money(a.extra??0),"Frakt och lossning enligt offert "+money(a.shipping??0),"Totalt inklusive moms "+money(total(a)),"Returfrakt vid ångrat köp "+money(a.returns??0),a.terms,...purchaseInfo.map(p=>p.join("\n"))].join("\n\n")
}
export function saveReceipt(title:string,txt:string){
 const url=URL.createObjectURL(new Blob(["\uFEFF"+txt],{type:"text/plain;charset=utf-8"}))
 const a=document.createElement("a");a.href=url;a.download=title+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
