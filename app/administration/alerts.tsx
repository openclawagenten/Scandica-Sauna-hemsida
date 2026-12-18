"use client"
import {createContext,useContext,useEffect,useState,type ReactNode} from "react"
import type {Inquiry} from "@/db/schema"
import type {MailReport} from "@/lib/offer-mail"
import {Mail,RefreshCw} from "lucide-react"
import {mail} from "@/lib/saunas"

type State=NonNullable<Inquiry["mailStatus"]>
const label:Record<State,string>={
  sending:"Skickar avisering …",
  accepted:"Mejltjänsten har tagit emot aviseringen.",
  activation:"FormSubmit behöver bekräfta adressen. Öppna aktiveringsmejlet till "+mail+" och klicka på länken. Testa sedan igen.",
  failed:"FormSubmit avvisade aviseringen.",
  unknown:"Vi fick ingen säker bekräftelse. Kontrollera inkorgen innan du försöker igen.",
  local:"Utskick är avstängda i den lokala förhandsvisningen."
}
const details:Record<NonNullable<MailReport["reason"]>,string>={
  challenge:"Mejltjänsten kräver en säkerhetskontroll i webbläsaren. Automatiska utskick fungerar inte så länge kravet finns kvar.",
  rate:"FormSubmit begränsar utskicken och angav ingen väntetid. Vi rekommenderar att du väntar 30 minuter före nästa försök.",
  service:"Mejltjänsten har ett tillfälligt fel. Försök igen senare.",
  redirect:"Mejltjänsten svarade med en omdirigering. Kontrollera inkorgen innan du testar igen.",
  origin:"FormSubmit kunde inte verifiera formulärets webbadress.",
  forbidden:"Mejltjänsten nekade servern åtkomst.",
  invalid:"Mejltjänsten godkände inte formulärets innehåll.",
  rejected:"FormSubmit avvisade utskicket utan en känd förklaring.",
  unexpected:"Svaret från mejltjänsten gick inte att tolka. Kontrollera inkorgen innan du testar igen.",
  network:"Kontakten med mejltjänsten bröts. Kontrollera inkorgen innan du testar igen."
}
function describe({status,http,reason}:MailReport){
  return (reason?details[reason]:label[status])+(http && reason?" (HTTP "+http+")":"")
}

// Bara den angivna väntetiden delas mellan säljarens knappar, även efter en omladdning.
const pauseKey="scandica-mail-retry-at"
const Pause=createContext({message:"",start:(_seconds:number)=>{}})
export function MailPause({children}:{children:ReactNode}){
  const [until,setUntil]=useState(()=>{
    try{
      const saved=Number(sessionStorage.getItem(pauseKey))
      if(saved>Date.now() && Number.isFinite(new Date(saved).getTime()))return saved
    }catch{}
    return 0
  })
  function start(seconds:number){
    const end=Date.now()+seconds*1000
    setUntil(end)
    try{sessionStorage.setItem(pauseKey,String(end))}catch{}
  }
  useEffect(()=>{
    if(!until)return
    let timer:number
    function check(){
      const left=until-Date.now()
      if(left>0)timer=window.setTimeout(check,Math.min(left,2147483647))
      else{
        setUntil(0)
        try{sessionStorage.removeItem(pauseKey)}catch{}
      }
    }
    check()
    return ()=>window.clearTimeout(timer)
  },[until])
  const when=until && new Date(until).toLocaleString("sv-SE",{timeZone:"Europe/Stockholm",dateStyle:"medium",timeStyle:"medium"})
  const message=until?"FormSubmit begränsar utskicken (HTTP 429). Försök igen tidigast "+when+" svensk tid.":""
  return <Pause.Provider value={{message,start}}>{children}</Pause.Provider>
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
  const pause=useContext(Pause)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState("")
  async function test(){
    setBusy(true)
    setMessage("")
    try{
      const result=await run()
      if(result.retryAfterSeconds){
        pause.start(result.retryAfterSeconds)
        setMessage("Väntetiden har gått ut. Du kan testa igen.")
        return
      }
      setMessage(result.status==="accepted"
        ? "FormSubmit tog emot testet. Kontrollera inkorgen och skräpposten för "+mail+"."
        : describe(result))
    }catch{setMessage("Säljarpanelen kunde inte bekräfta testet. Ladda om sidan och kontrollera inloggningen.")}
    finally{setBusy(false)}
  }
  return <section className="mail-setup">
    <div><h3>Testa offertmejl</h3>
    <p>FormSubmit skickar aviseringar till <strong>{mail}</strong>. Bekräfta adressen om du får ett aktiveringsmejl och testa sedan igen. Nya förfrågningar sparas här även om mejlet uteblir.</p>
    {(pause.message||message)&&<p role="status">{pause.message||message}</p>}</div>
    <button className="pill outline" type="button" disabled={busy||!!pause.message} onClick={test}><Mail size={17}/>{busy?"Skickar …":"Skicka testmejl"}</button>
  </section>
}

export function NoticeStatus({item}:{item:Inquiry}){
  const pause=useContext(Pause)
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
      if(report.retryAfterSeconds)pause.start(report.retryAfterSeconds)
      else setFeedback(describe(report))
    }
    catch{setFeedback("Kunde inte bekräfta utskicket. Uppdatera inkorgen för aktuell status.")}
    finally{setBusy(false)}
  }
  const canRetry=["failed","unknown","activation"].includes(shown)
  return <div className="mail-state"><small>Mejl till {mail}</small>
    <p role="status">{feedback||label[shown]}</p>
    {canRetry&&pause.message&&<p>{pause.message}</p>}
    {canRetry&&
      <button type="button" className="text-link" onClick={retry} disabled={busy||!!pause.message}>
        <RefreshCw size={15}/>{busy?"Skickar …":"Försök skicka aviseringen igen"}
      </button>}
  </div>
}
