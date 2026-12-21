"use client"

import {useEffect,useState} from "react"
import {ChartNoAxesColumn,ChevronDown,RefreshCw} from "lucide-react"
import {models,shortModelName} from "@/lib/saunas"
import "./visitor-stats.css"

type Row={page:string,source:string,event:string,n:number}
type Report={days:number,from:string,through:string,rows:Row[],leads:{model:number,n:number}[]}
const channels={profil:"Google Företagsprofil",boende:"Boende i Ullared",social:"Sociala medier",ovrigt:"Övriga och omärkta"}
const format=(n:number)=>n.toLocaleString("sv-SE")
function count(rows:Row[],event:string){
  return format(rows.reduce((sum,r)=>sum+(r.event===event?r.n:0),0))
}

function Results({report}:{report:Report}){
  const {rows,leads,from,through}=report
  const inquiries=(model?:number)=>format(leads.reduce((sum,l)=>sum+(model===undefined||l.model===model?l.n:0),0))
  const totals=[
    ["Sidvisningar",count(rows,"visning")],["Aktiva visningar",count(rows,"aktiv")],
    ["Telefonklick",count(rows,"telefon")],["Kartklick",count(rows,"karta")],
    ["Öppnade offertformulär",count(rows,"offert")],["Inkomna förfrågningar",inquiries()]
  ]
  return <>
    <p role="status">{from===through?from:from+" – "+through} · Svensk tid, inklusive idag</p>
    <dl>{totals.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <p>Samma person kan stå för flera sidvisningar. En visning räknas som aktiv vid den första tryckningen eller tangenttryckningen. Telefonklick visar hur ofta någon tryckt på telefonnumret.</p>
    <div className="visitor-tables">
      <div>
        <table>
          <caption>Intresse per bastumodell</caption>
          <thead><tr><th scope="col">Modell</th><th scope="col">Visningar</th><th scope="col">Formulär</th><th scope="col">Inkomna</th></tr></thead>
          <tbody>{models.map(({id})=>{
            const page=rows.filter(r=>r.page==="bastu"+id)
            return <tr key={id}><th scope="row">{shortModelName(id)}</th><td>{count(page,"visning")}</td><td>{count(page,"offert")}</td><td>{inquiries(id)}</td></tr>
          })}</tbody>
        </table>
        <p>Visningar och öppnade formulär gäller respektive produktsida. Inkomna avser alla sparade förfrågningar för modellen under perioden, även tester och förfrågningar från tiden före mätstart.</p>
      </div>
      <div>
        <table>
          <caption>Trafik från länkar</caption>
          <thead><tr><th scope="col">Källa</th><th scope="col">Visningar</th><th scope="col">Formulär</th><th scope="col">Telefonklick</th></tr></thead>
          <tbody>{Object.entries(channels).map(([key,label])=>{
            const channel=rows.filter(r=>r.source===key)
            return <tr key={key}><th scope="row">{label}</th><td>{count(channel,"visning")}</td><td>{count(channel,"offert")}</td><td>{count(channel,"telefon")}</td></tr>
          })}</tbody>
        </table>
        <p>Källan gäller bara sidan som den märkta länken öppnade. Formulär räknas när de öppnas. Inkomna förfrågningar kopplas inte till en källa.</p>
      </div>
    </div>
  </>
}

export default function VisitorStats(){
  const [open,setOpen]=useState(false)
  const [days,setDays]=useState(7)
  const [reload,setReload]=useState(0)
  const [result,setResult]=useState<Report|"login"|"error"|null>(null)
  useEffect(()=>{
    if(!open)return
    const request=new AbortController()
    async function load(){
      setResult(null)
      try{
        const res=await fetch("/api/butik",{
          method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
          body:JSON.stringify({action:"stats",days}),signal:request.signal
        })
        if(request.signal.aborted)return
        if(res.status===401||res.status===403){setResult("login");return}
        if(!res.ok)throw Error()
        const report=await res.json() as Report
        if(report.days!==days||!Array.isArray(report.rows)||!Array.isArray(report.leads))throw Error()
        if(!request.signal.aborted)setResult(report)
      }catch{
        if(!request.signal.aborted)setResult("error")
      }
    }
    load()
    return ()=>request.abort()
  },[open,days,reload])
  return <details className="visitor-stats" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary><ChartNoAxesColumn size={22}/>Besöksstatistik<ChevronDown size={20}/></summary>
    {open&&<div className="visitor-report">
      <div className="visitor-controls">
        <div role="group" aria-label="Period">
          {[1,7,30].map(n=><button type="button" key={n} aria-pressed={days===n} onClick={()=>setDays(n)}>{n===1?"Idag":n+" dagar"}</button>)}
        </div>
        <button type="button" disabled={!result} onClick={()=>setReload(n=>n+1)}><RefreshCw size={16}/>Uppdatera statistik</button>
      </div>
      {!result?<p role="status">Hämtar statistik …</p>
       :result==="login"?<p role="alert">Du behöver logga in igen. <button className="text-link" type="button" onClick={()=>window.location.reload()}>Ladda om sidan</button></p>
       :result==="error"?<p role="alert">Statistiken kunde inte hämtas. Tryck på Uppdatera statistik för att försöka igen.</p>
       :<Results report={result}/>}
    </div>}
  </details>
}
