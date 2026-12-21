"use client"
import {useEffect,useRef,useState} from "react"
import {ArrowRight,MapPin,Snowflake,X} from "lucide-react"
import {picture,models,money,saving,shortModelName,type Model,winterDiscount,winterOffer} from "@/lib/saunas"
import {street,VisitDialog} from "./visit"

const key=winterOffer?"scandica-vinter":"scandica-ullared"
const delay=15000
function remember(value:string){
 try{sessionStorage.setItem(key,value)}catch{/* Lagring kan vara avstängd. */}
}
type PopupProps={product:Model,onRequest:()=>void}|{product?:undefined,onRequest?:never}
export function VisitPopup({product,onRequest}:PopupProps){
 const [mode,setMode]=useState<"waiting"|"open"|"tab"|"map">("waiting")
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
   const greeting=Date.now()-start<27000&&document.querySelector(".julscen canvas[data-visit]")
   if(greeting||document.hidden||document.body.matches(".modal-open,.nav-open")||document.querySelector("dialog[open],.dropdown,input:not([type=range]):focus,textarea:focus,select:focus")){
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
 if(mode==="map")return <VisitDialog close={()=>{setMode("tab");requestAnimationFrame(()=>tab.current?.focus({preventScroll:true}))}}/>
 if(mode==="tab")return <button type="button" className={winterOffer?"visit-tab winter-tab":"visit-tab"} ref={tab} onClick={()=>{
  setMode("open")
  requestAnimationFrame(()=>close.current?.focus({preventScroll:true}))
 }}>{winterOffer?"Ditt vintererbjudande":"Se bastun i Ullared"}</button>
 return <aside className={"visit-popup"+(product?" on-product":"")+(winterOffer?" winter-popup":"")} ref={card} aria-labelledby="popup-title" aria-live="polite">
  <button type="button" ref={close} className="round popup-close" onClick={minimize} aria-label={winterOffer?"Minimera vintererbjudandet":"Minimera inbjudan"}><X size={20}/></button>
  <img src={picture("ett-vinter")} alt=""/>
  {winterOffer?<div className="popup-copy">
   <p className="kicker"><Snowflake size={16}/>Vintererbjudande</p>
   <h2 id="popup-title"><span>{winterDiscount} % rabatt</span> på alla bastumodeller</h2>
   <p>{product?<>Du sparar <b>{money(saving(product))}</b> på {shortModelName(product.id)}.</>:<>Spara upp till <b>{money(Math.max(...models.map(saving)))}</b>.</>} Rabatten är redan avdragen från grundpriset. Tillval och frakt tillkommer.</p>
   {product?<button type="button" className="pill dark" aria-haspopup="dialog" onClick={()=>{setMode("tab");onRequest()}}>Få en kostnadsfri offert <ArrowRight size={17}/></button>:
    <a className="pill dark" href="#modeller" onClick={()=>setMode("tab")}>Se alla vinterpriser <ArrowRight size={17}/></a>}
  </div>:<div className="popup-copy">
   <p className="kicker"><MapPin size={16}/>Visning i Ullared</p>
   <h2 id="popup-title">Vill du se bastun på plats?</h2>
   <p>Kliv in och provsitt lavarna. Du är varmt välkommen till oss på <b>{street}</b> i Ullared.</p>
   {product?<button type="button" className="pill dark" aria-haspopup="dialog" onClick={()=>setMode("map")}>Visa på kartan <ArrowRight size={17}/></button>:
    <a className="pill dark" href="#visning" onClick={()=>setMode("tab")}>Visa på kartan <ArrowRight size={17}/></a>}
  </div>}
 </aside>
}
