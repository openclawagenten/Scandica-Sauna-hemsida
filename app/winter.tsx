"use client"
import {useEffect,useRef,useState} from "react"
import {ArrowRight,Snowflake,X} from "lucide-react"
import {cost,models,money,picture,regularCost,winterDiscount,type Model} from "@/lib/saunas"

type Variant={m:Model,metal:boolean}
export function saving({m,metal}:Variant){
 return regularCost(m,metal)-cost(m,metal)
}

export function WinterPrice({m,metal,extras=0,compact=false,details=false}:Variant&{extras?:number,compact?:boolean,details?:boolean}){
 return <div className="winter-price">
  <div className="winter-figures">
   <div>{!compact&&<small>Tidigare lägsta pris</small>}<s>{money(regularCost(m,metal)+extras)}</s></div>
   <div>{!compact&&<small>Vinterpris från</small>}<strong>{money(cost(m,metal)+extras)}</strong></div>
  </div>
  {details&&<div className="winter-detail">Inkl. moms <b>Du sparar {money(saving({m,metal}))}</b></div>}
 </div>
}

const key="scandica-vinter-2026"
const delay=15000
const maxSaving=Math.max(...models.flatMap(m=>[false,true].map(metal=>saving({m,metal}))))
function remember(value:string){
 try{sessionStorage.setItem(key,value)}catch{/* Lagring kan vara avstängd. */}
}
type OfferProps={selection?:Variant,request?:()=>void}
export function WinterOffer({selection,request}:OfferProps){
 const [mode,setMode]=useState<"waiting"|"open"|"tab">("waiting")
 const card=useRef<HTMLElement>(null)
 const tab=useRef<HTMLButtonElement>(null)
 const close=useRef<HTMLButtonElement>(null)
 useEffect(()=>{
  let saved=null
  try{saved=sessionStorage.getItem(key)}catch{}
  if(saved==="seen"){setMode("tab");return}
  // Behåll besökets starttid när kunden går vidare till en produktsida.
  const start=Number(saved)||performance.timeOrigin||Date.now()
  remember(String(start))
  let timer:number
  function show(){
   if(document.hidden||document.body.matches(".modal-open,.nav-open")||document.querySelector("dialog[open],.dropdown,input:not([type=range]):focus,textarea:focus,select:focus")){
    timer=window.setTimeout(show,600)
    return
   }
   remember("seen")
   setMode("open")
  }
  timer=window.setTimeout(show,Math.max(0,start+delay-Date.now()))
  function restore(e:PageTransitionEvent){
   if(e.persisted){
    try{if(sessionStorage.getItem(key)==="seen"){clearTimeout(timer);setMode("tab")}}catch{}
   }
  }
  window.addEventListener("pageshow",restore)
  return ()=>{clearTimeout(timer);window.removeEventListener("pageshow",restore)}
 },[])
 function minimize(){
  if(card.current?.contains(document.activeElement))requestAnimationFrame(()=>tab.current?.focus({preventScroll:true}))
  setMode("tab")
 }
 useEffect(()=>{
  if(mode!=="open")return
  function escape(event:KeyboardEvent){
   if(event.key==="Escape"&&!document.querySelector("dialog[open]"))minimize()
  }
  function outside(event:PointerEvent){
   if(!card.current?.contains(event.target as Node))setMode("tab")
  }
  document.addEventListener("keydown",escape)
  document.addEventListener("pointerdown",outside)
  return ()=>{document.removeEventListener("keydown",escape);document.removeEventListener("pointerdown",outside)}
 },[mode])
 if(mode==="waiting")return null
 if(mode==="tab")return <button type="button" className="winter-tab" ref={tab} onClick={()=>{
  setMode("open")
  requestAnimationFrame(()=>close.current?.focus({preventScroll:true}))
 }}>Ditt vintererbjudande</button>
 return <aside className={"winter-offer"+(selection?" on-product":"")} ref={card} aria-labelledby="winter-title" aria-live="polite">
  <button type="button" ref={close} className="round winter-close" onClick={minimize} aria-label="Minimera vintererbjudandet"><X size={20}/></button>
  <img src={picture("ett-vinter")} alt=""/>
  <div className="winter-copy">
   <p className="kicker"><Snowflake size={16}/>Vintererbjudande</p>
   <h2 id="winter-title"><em>{winterDiscount} %</em> rabatt på alla bastur</h2>
   <p>{selection?<>Du sparar <b>{money(saving(selection))}</b> på din Sauna {selection.m.id} med {selection.metal?"falsad plåt":"träpanel"}.</>:<>Spara upp till <b>{money(maxSaving)}</b> på din egen bastu.</>} Rabatten är redan avdragen i priset.</p>
   {request?<button className="pill dark" onClick={()=>{setMode("tab");request()}}>Begär offert <ArrowRight size={17}/></button>:
    <a className="pill dark" href="#modeller" onClick={()=>setMode("tab")}>Se vinterpriserna <ArrowRight size={17}/></a>}
  </div>
 </aside>
}
