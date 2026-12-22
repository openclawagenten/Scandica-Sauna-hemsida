"use client"
import {useState} from "react"
import {ChevronDown,MessageSquareText,RefreshCw} from "lucide-react"
import type {Feedback} from "@/db/schema"
import {time} from "@/lib/shop"
import "./visitor-stats.css"

export default function ReviewInbox(){
  const [items,setItems]=useState<Feedback[]>([])
  const [more,setMore]=useState(false)
  const [status,setStatus]=useState<"idle"|"loading"|"ready"|"error">("idle")
  async function load(before?:number){
    if(status==="loading")return
    setStatus("loading")
    try{
      const response=await fetch("/api/butik",{
        method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
        body:JSON.stringify({action:"reviews",before})
      })
      if(!response.ok)throw Error()
      const data=await response.json() as {items:Feedback[],more:boolean}
      setItems(prev=>before?[...prev,...data.items]:data.items)
      setMore(data.more)
      setStatus("ready")
    }catch{
      setItems([])
      setMore(false)
      setStatus("error")
    }
  }
  return <details className="visitor-stats" onToggle={e=>{if(e.currentTarget.open)void load()}}>
    <summary><MessageSquareText size={22}/>Inkomna recensioner<ChevronDown size={20}/></summary>
    <div className="visitor-report">
      <div className="visitor-controls">
        <p>Privata svar från hemsidan</p>
        <button type="button" disabled={status==="loading"} onClick={()=>load()}><RefreshCw size={16}/>Uppdatera</button>
      </div>
      {status==="loading"&&<p role="status">Hämtar recensioner …</p>}
      {status==="error"&&<p role="alert">Kunde inte läsa recensionerna. Kontrollera din inloggning och försök igen.</p>}
      {status==="ready"&&!items.length&&<p>Inga recensioner ännu.</p>}
      {items.map(item=><details key={item.id} className="inbox-row">
        <summary><span>{item.headline||"Utan rubrik"}<small>{time(item.created)}</small></span><strong>{item.rating}/5</strong></summary>
        {item.experienceDate&&<p>Datum för upplevelsen · {item.experienceDate}</p>}
        <p className="pre">{item.comment||"Ingen kommentar."}</p>
      </details>)}
      {more&&<button type="button" className="text-link" disabled={status==="loading"} onClick={()=>load(items.at(-1)?.id)}>Visa äldre recensioner</button>}
    </div>
  </details>
}
