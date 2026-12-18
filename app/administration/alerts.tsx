"use client"
import {useEffect,useState} from "react"
import type {Inquiry} from "@/db/schema"
import {Mail,RefreshCw} from "lucide-react"
import {mail} from "@/lib/saunas"

type State=NonNullable<Inquiry["mailStatus"]>
const label:Record<State,string>={
  sending:"Skickar avisering …",
  accepted:"Mejltjänsten har tagit emot aviseringen.",
  activation:"Bekräfta först adressen i mejlet från FormSubmit.",
  failed:"Mejltjänsten nekade aviseringen.",
  unknown:"Vi fick ingen säker bekräftelse. Kontrollera inkorgen innan du försöker igen.",
  local:"Utskick är avstängda i den lokala förhandsvisningen."
}
async function run(id?:string){
  const res=await fetch("/api/butik",{
    method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
    body:JSON.stringify(id?{action:"mailRetry",id}:{action:"mailTest"})
  })
  const data=await res.json() as {status?:State,error?:string}
  if(!res.ok || !data.status)throw Error(data.error||"Utskicket kunde inte kontrolleras.")
  return data.status
}

export function TestMail(){
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState("")
  async function test(){
    setBusy(true)
    try{
      const result=await run()
      setMessage(result==="accepted"
        ? "Testet har tagits emot av mejltjänsten. Kontrollera inkorgen och skräpposten för "+mail+"."
        : label[result])
    }catch{setMessage("Kunde inte bekräfta testet. Kontrollera inloggningen och försök igen.")}
    finally{setBusy(false)}
  }
  return <section className="mail-setup">
    <div><h3>Mejl vid ny offertförfrågan</h3>
    <p>Aviseringar går till <strong>{mail}</strong>. Testa från den adress ni använder för butiken. Första gången behöver ni öppna mejlet från FormSubmit och bekräfta adressen. Testa sedan igen för att kontrollera leveransen.</p>
    {message&&<p role="status">{message}</p>}</div>
    <button className="pill outline" type="button" disabled={busy} onClick={test}><Mail size={17}/>{busy?"Skickar …":"Skicka testmejl"}</button>
  </section>
}

export function NoticeStatus({item}:{item:Inquiry}){
  const [state,setState]=useState(item.mailStatus)
  const [busy,setBusy]=useState(false)
  const [stale,setStale]=useState(false)
  const [error,setError]=useState("")
  useEffect(()=>{
    if(state!=="sending" || !item.mailAttempt)return
    const t=setTimeout(()=>setStale(true),Math.max(0,61000+item.mailAttempt-Date.now()))
    return ()=>clearTimeout(t)
  },[state,item.mailAttempt])
  if(!state)return null
  const shown=stale&&state==="sending"?"unknown":state
  async function retry(){
    setBusy(true)
    setError("")
    try{setState(await run(item.id))}
    catch{setError("Kunde inte bekräfta utskicket. Uppdatera inkorgen för aktuell status.")}
    finally{setBusy(false)}
  }
  return <div className="mail-state"><small>Mejl till {mail}</small>
    <p role="status">{error||label[shown]}</p>
    {["failed","unknown","activation"].includes(shown)&&
      <button type="button" className="text-link" onClick={retry} disabled={busy}>
        <RefreshCw size={15}/>{busy?"Skickar …":"Försök skicka aviseringen igen"}
      </button>}
  </div>
}
