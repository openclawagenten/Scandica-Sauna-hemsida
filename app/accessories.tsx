"use client"
import {ChevronDown,Minus,Plus,Check} from "lucide-react"
import {options,configuration,extrasTotal,type Counts} from "@/lib/options"
import {money} from "@/lib/saunas"

export function Accessories({counts,update}:{counts:Counts,update:(values:Counts)=>void}){
 const total=extrasTotal(configuration(false,counts))
 return <details className="accessories">
  <summary>Tillval <span>{total ? "+ "+money(total) : "Visa priser"}</span><ChevronDown size={19}/></summary>
  {options.map(o=>{
   const n=counts[o.id]??0
   function change(q:number){update({...counts,[o.id]:q})}
   const label=<span className="accessory-name">{o.name}{o.note&&<small>{o.note}</small>}<span>{money(o.price)}{o.unit==="st"?"/st":o.unit?" per "+o.unit:""}</span></span>
   return o.unit?<div key={o.id} className="accessory-row">
    {label}
    <div role="group" aria-label={o.name} className="quantities">
     <button type="button" aria-label={"Minska antal – "+o.name} disabled={!n} onClick={()=>change(n-1)}><Minus size={16}/></button>
     <output aria-label={"Antal – "+o.name}>{n}</output>
     <button type="button" aria-label={"Öka antal – "+o.name} disabled={n===99} onClick={()=>change(n+1)}><Plus size={16}/></button>
    </div>
   </div>:<button type="button" key={o.id} className="accessory-row" aria-pressed={!!n} onClick={()=>change(n?0:1)}>{label}<span className="box-check">{n>0&&<Check size={18}/>}</span></button>
  })}
 </details>
}
