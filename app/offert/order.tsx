"use client"
import {useEffect,useState} from "react"
import {Check,Download} from "lucide-react"
import {describe,localDate,receipt,saveReceipt,send,time,total} from "@/lib/shop"
import type {Inquiry} from "@/db/schema"
import {selectedOptions} from "@/lib/options"
import {cover,call,cost,mail,models,money,picture,regularCost,size} from "@/lib/saunas"
import {Terms} from "@/app/terms"
import {useNight} from "@/app/lighting"
import {Info,PhoneLink} from "@/app/common"

export default function Order(){
 const night=useNight()
 const [secret,setKey]=useState(""),[offer,set]=useState<Inquiry|null>(null),[status,write]=useState(""),[email,contact]=useState("")
 useEffect(()=>{setKey(window.location.hash.slice(1));const change=()=>{set(null);setKey(window.location.hash.slice(1));write("")};window.addEventListener("hashchange",change);return ()=>window.removeEventListener("hashchange",change)},[])
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault()
  if(status==="wait"||offer?.bought)return
  const address=new FormData(e.currentTarget).get("address")
  write("wait")
  try{
   const r=await send(offer?{action:"accept",secret,email,address,confirmed:true,amount:total(offer)}:{action:"view",secret,email})
   set(r.offer);write("");window.scrollTo(0,0)
   if(offer&&r.offer.bought)saveReceipt(r.offer.id,receipt(r.offer))
  }catch(err){write((err as Error).message)}
 }
 const problem=status&&status!=="wait"?<p className="error" role="alert">{status}</p>:null
 if(!offer)return <><p className="kicker">Scandica Sauna</p><h1>Din offert</h1>{secret?<form method="post" className="shopform" onSubmit={submit}><p>Ange samma e-postadress som i din förfrågan för att se offerten eller din bekräftelse.</p>
 <label>E-post<input required type="email" autoComplete="email" value={email} onChange={e=>contact(e.target.value)}/></label>
 {problem}<button className="pill dark" disabled={status==="wait"}>Öppna offert</button></form>:<p>Öppna hela länken du fått från oss. Om du saknar en länk, ring <PhoneLink className="inline-phone"/>.</p>}</>
 const a=offer,m=models[a.model-1],expired=!a.bought&&a.expires!<localDate()
 return <div className="checkout stack">
 <p className="kicker">Referens {a.id}</p>
 <h1>{a.bought?"Tack för din beställning!":"Din offert"}</h1>
 <p>{a.bought?"Vi tog emot din beställning "+time(a.bought)+". Betalning sker separat enligt villkoren nedan. Spara gärna din bekräftelse.":"Giltig till och med "+a.expires} </p>
 <div className="selected-product"><img src={picture(cover(m,a.metal,a.fire,a.configuration?.brown,night))} alt={m.heading} style={{objectPosition:m.id===1&&a.metal?"95%":"50%"}}/><div><b>{describe(a)}</b><p>1 st · {size(m)}</p></div></div>
 {a.configuration?.items.length?<div><h3>Valda tillbehör</h3><p className="pre">{selectedOptions(a.configuration)}</p></div>:null}
 <div><h3>Leverans och betalning</h3><p className="pre">{a.terms}</p></div>
 <div><h3>Dina uppgifter</h3><p>{a.name} · {a.email} · {a.phone}<br/>{a.address} {a.zip}, Sverige</p></div>
 <div className="invoice">
 {!a.bought&&!expired&&a.price===cost(m,a.metal)?<p className="invoice-winter">Bastu med vinterrabatt
  <span><small>Tidigare lägsta pris <s>{money(regularCost(m,a.metal))}</s></small> <strong>{money(a.price)}</strong></span>
 </p>:<p>Grundpris <span>{money(a.price)}</span></p>}
 <p>Tillval och värmekälla <span>{money(a.extra??0)}</span></p><p>Frakt och lossning enligt offert <span>{money(a.shipping??0)}</span></p><p><strong>Totalt inklusive moms</strong><strong>{money(total(a))}</strong></p></div>
 <p>Vid ångrat köp är kostnaden för returtransport {money(a.returns??0)}. Se fullständiga villkor nedan.</p>
 <Info title="Köpvillkor och ångerblankett"><Terms/></Info>
 <button className="pill outline" onClick={()=>saveReceipt(a.id,receipt(a))}><Download size={18}/>{a.bought?"Spara beställningsbekräftelse":"Spara offert och villkor"}</button>
 {a.bought?<a className="text-link" href="/angra">Ångra köp</a>:expired?<p>Giltighetstiden har passerat. <a className="text-link" href={"mailto:"+mail}>Be oss om en ny offert</a>.</p>:
 <form method="post" className="shopform" onSubmit={submit}>
 <label>Leveransadress och ort (postnummer {a.zip})<input name="address" placeholder="Gatuadress och ort" minLength={5} maxLength={220} autoComplete="street-address" required/></label>
 <p>Läs igenom uppgifterna. Om något behöver ändras, <a className="text-link" href={call}>ring oss</a> innan du beställer.</p>
 <label className="check-field"><input type="checkbox" required/><span>Jag har kontrollerat uppgifterna, godkänner <a className="text-link" href="/kopvillkor" target="_blank" rel="noopener">köpvillkoren</a> och accepterar offertens totalpris på {money(total(a))} inklusive moms. Jag får bekräftelsen som nedladdningsbar textfil.</span></label>
 {problem}
 <button className="pill dark" disabled={status==="wait"}>{status==="wait"?"Registrerar …":"Beställ med betalningsskyldighet"}</button></form>}
 </div>
}
