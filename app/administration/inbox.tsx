"use client"
import {useEffect,useState} from "react"
import {TestMail,NoticeStatus} from "./alerts"
import VisitorStats from "./visitor-stats"
import ReviewInbox from "./review-inbox"
import {Mail,RefreshCw,Copy} from 'lucide-react'
import type {Inquiry,withdrawals} from "@/db/schema"
import {describe,localDate,priceLabels,receipt,saveReceipt,send,time,total} from '@/lib/shop'
import {selectedOptions,extrasTotal} from "@/lib/options"
import {money,phone} from '@/lib/saunas'
type Notice=typeof withdrawals.$inferSelect
function Row({item}:{item:Inquiry}){
 const [a,set]=useState(item),[editing,edit]=useState(!item.secret),[state,setState]=useState("")
 const [extra,add]=useState(item.extra??0),[shipping,ship]=useState(item.shipping??0)
 const {sauna,extras,included,legacyWood}=priceLabels(a)
 const link=a.secret?window.location.origin+"/offert#"+a.secret:""
 const subject=encodeURIComponent("Scandica Sauna · "+(a.bought?"Beställningsbekräftelse ":"Offert ")+a.id)
 const message=encodeURIComponent("Hej "+a.name+"!\n\n"+(a.bought?"Tack för din beställning! Här är din bekräftelse.\n\n"+receipt(a):"Här är din personliga offert för "+describe(a)+". Totalpris inklusive moms och frakt är "+money(total(a))+".\n\n"+link+"\n\nÖppna länken och ange din e-postadress för att läsa villkoren och beställa. Offerten gäller till och med "+a.expires+".")+"\n\nMed vänlig hälsning\nScandica Sauna\n"+phone)
 async function save(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();const fields=Object.fromEntries(new FormData(e.currentTarget))
  setState("Sparar …")
  try{const r=await send({action:"quote",id:a.id,previous:a.secret,terms:fields.terms,expires:fields.expires,returns:Number(fields.returns),extra,shipping})
   set(r.offer);edit(false);setState("Offerten är sparad. Skicka länken till kunden.")
  }catch(err){setState((err as Error).message)}
 }
 useEffect(()=>{
   function focusItem(){
     if(window.location.hash==="#"+a.id){
       const row=document.getElementById(a.id) as HTMLDetailsElement|null
       if(row){row.open=true;row.scrollIntoView({block:"start"})}
     }
   }
   focusItem()
   window.addEventListener("hashchange",focusItem)
   return ()=>window.removeEventListener("hashchange",focusItem)
 },[a.id])
 return <details className="inbox-row" id={a.id}>
 <summary><span><b>{a.name}</b> · {a.id}<small>{describe(a)}</small>{a.mailStatus&&["failed","unknown","activation"].includes(a.mailStatus)&&<small className="mail-warning">Kontrollera mejlaviseringen</small>}</span><span>{a.bought?"Beställd":a.secret?a.expires!<localDate()?"Utgången":"Offert skapad":"Ny"}<small>{time(a.created)}</small></span></summary>
 <div className="order-data">
 <div><h3>Kontaktuppgifter</h3><p>{a.name}<br/>{a.address} {a.zip}</p>
 <a className="text-link" href={"tel:"+a.phone}>{a.phone}</a><br/><a className="text-link" href={"mailto:"+a.email}>{a.email}</a>
 {a.configuration?.items.length?<p className="pre"><b>Valda tillbehör · {money(extrasTotal(a.configuration))}</b><br/>{selectedOptions(a.configuration)}</p>:null}
 <p className="pre">{a.message}</p><p>{sauna} {money(a.price)}</p>
 {included&&<p>{included}</p>}<NoticeStatus item={a}/></div>
 <div>
 {editing&&!a.bought?<form method="post" className="shopform" onSubmit={save}>
 <h3>{a.secret?"Ersätt offert":"Skapa offert"}</h3>
 <p>{legacyWood?"Äldre förfrågan. Kontrollera att beloppet för tillval och värmekälla inkluderar vedkamin med skorstenspaket.":"Kontrollera beloppet för tillval inklusive moms."}</p>
 <div className="two-fields"><label>{extras}<input type="number" min={0} required defaultValue={extra} placeholder="0" onChange={e=>add(Number(e.target.value))}/></label>
 <label>Frakt och lyft<input type="number" min={0} required defaultValue={shipping} placeholder="0" onChange={e=>ship(Number(e.target.value))}/></label></div>
 <div className="two-fields"><label>Returfrakt vid ånger<input required min={0} name="returns" type="number" defaultValue={a.returns??""}/></label>
 <label>Giltig till och med<input required type="date" min={localDate()} name="expires" defaultValue={a.expires??""}/></label></div>
 <label>Specifikation, betalningsvillkor och leverans<textarea required minLength={20} maxLength={3500} rows={6} name="terms" defaultValue={a.terms??""} placeholder="Ange utrustning, tillägg, leveranstid, lossning och lyft, betalningssätt samt förfallodatum."/></label>
 <label className="check-field"><input type="checkbox" required/>Jag har kontrollerat att utförande, leverans och villkor är korrekta.{a.secret?" Den tidigare länken slutar fungera.":""}</label>
 <strong>Totalt {money(a.price+extra+shipping)}</strong>
 <button className="pill dark" disabled={state==="Sparar …"}>Skapa offertlänk</button>
 {a.secret&&<button type="button" className="text-link" onClick={()=>edit(false)}>Avbryt ändringar</button>}</form>:
 <div className="stack"><h3>{a.bought?"Beställd "+time(a.bought):"Giltig till "+a.expires}</h3><p className="pre">{a.terms}</p><strong>Totalt {money(total(a))}</strong>
 {!a.bought&&<><label>Personlig offertlänk<input readOnly value={link} onFocus={e=>e.target.select()}/></label>
 <button className="pill outline" onClick={async()=>{try{await navigator.clipboard.writeText(link);setState("Länk kopierad.")}catch{setState("Markera och kopiera länken i fältet.")}}}><Copy size={16}/>Kopiera offertlänk</button></>}
 <a className="pill dark" href={"mailto:"+a.email+"?subject="+subject+"&body="+message}><Mail size={18}/>{a.bought?"Öppna orderbekräftelse i e-post":"Öppna offert i e-post"}</a>
 <button className="text-link" onClick={()=>saveReceipt(a.id,receipt(a))}>Spara underlag</button>
 {!a.bought&&<button className="text-link" onClick={()=>{setState("");edit(true)}}>Ersätt offert</button>}</div>}
 <p role="status">{state}</p></div>
 </div></details>
}
export default function Inbox(){
 const [list,update]=useState<Inquiry[]>([]),[notices,setNotices]=useState<Notice[]>([]),[error,status]=useState("Hämtar …")
 async function load(){
  status("Hämtar …")
  try{const r=await fetch("/api/butik",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"inbox"})})
   if(!r.ok)throw Error()
   const data=await r.json() as {orders:Inquiry[],notices:Notice[]}
   update(data.orders);setNotices(data.notices);status("")
  }catch{update([]);setNotices([]);status("Kunde inte läsa inkorgen. Kontrollera din inloggning och försök igen.")}
 }
 useEffect(()=>{load()},[])
 return <><div className="section-head"><h1>Förfrågningar och köp</h1><button className="pill outline" onClick={load}><RefreshCw size={17}/>Uppdatera</button></div>
 <p>Öppna en förfrågan för att skapa en offert. Du skickar själv e-postutkastet till kunden. Kontrollera inkorgen här för att följa köp och ångermeddelanden.</p>
 <VisitorStats/>
 <ReviewInbox/>
 <TestMail/>
 {error?<p role="status">{error}</p>:<>
 {notices.length>0&&<div className="admin-notices"><h3>Inkomna ångermeddelanden</h3><p>Kontrollera kund och order innan du behandlar en retur.</p>{notices.map(n=><p key={n.id}>{time(n.created)} · {n.ref} · {n.name} · {n.email} · {n.id}</p>)}</div>}
 {!list.length&&<p>Inga förfrågningar ännu.</p>}
 {list.map(a=><Row key={a.id+"-"+a.sent+"-"+a.bought+"-"+a.mailStatus+"-"+a.mailAttempt} item={a}/>)}</>}
 </>
}
