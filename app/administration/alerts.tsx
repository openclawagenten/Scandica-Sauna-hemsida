"use client"
import {useEffect,useState} from "react"
import type {Inquiry} from "@/db/schema"
import type {MailReport} from "@/lib/offer-mail"
import {Mail,RefreshCw} from "lucide-react"
import {mail} from "@/lib/saunas"

type State=NonNullable<Inquiry["mailStatus"]>
const label:Record<State,string>={
  sending:"Skickar avisering …",
  accepted:"Mejltjänsten har tagit emot aviseringen.",
  activation:"Aviseringen väntade på aktivering hos den tidigare mejltjänsten. Kontrollera inkorgen innan du skickar igen.",
  failed:"Det gick inte att skicka aviseringen.",
  unknown:"Vi fick ingen säker bekräftelse. Kontrollera inkorgen innan du försöker igen.",
  local:"Utskick är avstängda i den lokala förhandsvisningen."
}
const details:Record<NonNullable<MailReport["reason"]>,string>={
  configuration:"Kontrollera kopplingen till Email Sending och avsändaradressen i Cloudflare.",
  sender:"Kontrollera att avsändardomänen är aktiv i Cloudflare under Email Sending.",
  recipient:"Kontrollera att "+mail+" är verifierad i Cloudflare under Email Routing → Destination Addresses.",
  pending:"Cloudflare förbereder avsändardomänen. Vänta tills den är aktiv under Email Sending.",
  blocked:"Cloudflare har spärrat utskicket. Kontrollera kontots status och spärrade adresser under Email Sending.",
  delivery:"Cloudflare kunde inte leverera mejlet. Kontrollera leveransloggen under Email Sending.",
  rate:"Cloudflare begränsar utskicken just nu. Försök igen senare.",
  service:"Cloudflare kunde inte bekräfta utskicket. Kontrollera inkorgen innan du testar igen.",
  invalid:"Cloudflare godkände inte mejlets innehåll."
}
function describe({status,reason}:MailReport){
  return reason?details[reason]:label[status]
}

async function run(id?:string){
  const res=await fetch("/api/butik",{
    method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
    body:JSON.stringify(id?{action:"mailRetry",id}:{action:"mailTest"})
  })
  const data=await res.json() as MailReport & {error?:string}
  if(!res.ok || !data.status)throw Error(data.error||"Utskicket kunde inte kontrolleras.")
  return data
}

export function TestMail(){
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState("")
  async function test(){
    setBusy(true)
    setMessage("")
    try{
      const result=await run()
      setMessage(result.status==="accepted"
        ? "Cloudflare tog emot testet. Kontrollera inkorgen och skräpposten för "+mail+"."
        : describe(result))
    }catch{setMessage("Säljarpanelen kunde inte bekräfta testet. Ladda om sidan och kontrollera inloggningen.")}
    finally{setBusy(false)}
  }
  return <section className="mail-setup">
    <div><h3>Testa offertmejl</h3>
    <p>Cloudflare skickar aviseringar till <strong>{mail}</strong>. Testet är frivilligt. Alla nya förfrågningar sparas här även om mejlet uteblir.</p>
    {message&&<p role="status">{message}</p>}</div>
    <button className="pill outline" type="button" disabled={busy} onClick={test}><Mail size={17}/>{busy?"Skickar …":"Skicka testmejl"}</button>
  </section>
}

export function NoticeStatus({item}:{item:Inquiry}){
  const [state,setState]=useState(item.mailStatus)
  const [busy,setBusy]=useState(false)
  const [stale,setStale]=useState(false)
  const [feedback,setFeedback]=useState("")
  useEffect(()=>{
    if(state!=="sending" || !item.mailAttempt)return
    const t=setTimeout(()=>setStale(true),Math.max(0,61000+item.mailAttempt-Date.now()))
    return ()=>clearTimeout(t)
  },[state,item.mailAttempt])
  if(!state)return null
  const shown=stale&&state==="sending"?"unknown":state
  async function retry(){
    setBusy(true)
    setFeedback("")
    try{
      const report=await run(item.id)
      setState(report.status)
      setFeedback(describe(report))
    }
    catch{setFeedback("Kunde inte bekräfta utskicket. Uppdatera inkorgen för aktuell status.")}
    finally{setBusy(false)}
  }
  const canRetry=["failed","unknown","activation"].includes(shown)
  return <div className="mail-state"><small>Mejl till {mail}</small>
    <p role="status">{feedback||label[shown]}</p>
    {canRetry&&
      <button type="button" className="text-link" onClick={retry} disabled={busy}>
        <RefreshCw size={15}/>{busy?"Skickar …":"Försök skicka aviseringen igen"}
      </button>}
  </div>
}
