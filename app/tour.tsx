"use client"
import {useCallback,useEffect,useRef,useState,type CSSProperties} from "react"
import {Plus,ArrowRight,Flame,Zap} from "lucide-react"
import {doubleOutlet} from "@/lib/options"
import {models,modelName,shortModelName,picture,cover,productUrl,money,woodSupplement} from "@/lib/saunas"
import {Controls,Modal,useSwipe} from "./common"
import {useNight} from "./lighting"
import {Doorway} from "./doorway"
import {Passage,passageFiles,roomFiles} from "./passage"

type Point={name:string,text:string,wide:[number,number],portrait:[number,number],outlet?:boolean}
function points(id:number,fire:boolean,hall:boolean):Point[]{
 if(id===1&&hall)return [
  {name:"Förrummet",text:"Entrén är bakom dig. Byt om på bänken och gå vidare genom glasdörren till höger.",wide:[50,65],portrait:[48,61]},
  {name:"Infälld belysning",text:"En infälld spotlight i taket lyser upp förrummet när du kommer in från mörkret.",wide:[59,22],portrait:[63,35]},
  {name:doubleOutlet.name,text:"Välj antal under Tillval. Varje uttag har plats för två stickproppar och kostar "+money(doubleOutlet.price)+".",wide:[36.9,69.6],portrait:[34.1,62.3],outlet:true}
 ]
 const details:Point[]=[
  {name:id===3?"Glasfront med entré":"Panoramafönster",
   text:id===3?"Fönstret och dörren sitter sida vid sida. Båda är av 8 mm härdat glas.":"Från båda lavarna ser du ut genom 200 × 195 cm panoramaglas. Det härdade glaset är 8 mm tjockt.",
   wide:[id===3?60:50,39],portrait:[id===3?63:50,44]},
  {name:fire?"Vedkamin":"Harvia Cilindro",
   text:fire?"Se elden genom glasluckan. Vedkamin med skorstenspaket kostar "+money(woodSupplement)+" extra på alla tre modeller.":"Elaggregatet på 9 kW med Wi-Fi ingår. Stenarna lagrar värme och ger ånga när du öser på vatten.",
   wide:[[16,84,75][id-1],58],portrait:[id===1?15:id===2?85:fire?81:85,55]},
  {name:"Lavar i två nivåer",text:"Sittytorna är av al. På den övre laven är det varmare, på den nedre något svalare.",
   wide:[56,90],portrait:[57,67]}
 ]
 if(id!==1)details.push({
   name:id===2?"Entré på sidan":"Entré på framsidan",
   text:id===2?"Helglasdörren sitter på sidan och lämnar hela fronten fri för utsikten.":"Du kliver rakt in från framsidan genom en helglasdörr med rund träknopp.",
   wide:[id===2?16:31,40],portrait:[id===2?16:32,47]
 })
 return details
}

function placement(point:Point){
 const {wide:[x,y],portrait:[mx,my]}=point
 return {"--x":x/100,"--y":y/100,"--mx":mx/100,"--my":my/100} as CSSProperties
}

const reducedMotion="(prefers-reduced-motion: reduce)"
const portrait="(max-aspect-ratio: 5/4)"
type Phase="loading"|"opening"|"entering"|"inside"|"waiting"|"out"|"back"

// A dynamically mounted <picture> can fetch both full-sized files in
// WebKit. Give each room a single source, changing it only at the crop boundary.
function useRoomFormat(){
 const [query]=useState(()=>window.matchMedia(portrait))
 const [tall,setTall]=useState(query.matches)
 useEffect(()=>{
  const update=()=>setTall(query.matches)
  query.addEventListener("change",update)
  update()
  return ()=>query.removeEventListener("change",update)
 },[query])
 return tall?"tall":"wide"
}

type TourProps={
 start:number
 openingPhoto?:string
 startFire?:boolean
 metal?:boolean
 brown?:boolean
 close:()=>void
 onSelect?:(id:number,fire:boolean)=>void
}
export function Tour({start,openingPhoto,startFire=false,metal=true,brown=false,close,onSelect}:TourProps){
 const night=useNight(),format=useRoomFormat()
 const [id,select]=useState(start), [detail,choose]=useState(0), [hall,setHall]=useState(false),[fire,heat]=useState(startFire)
 // Select the rendering path once. Safari's toolbar can resize the viewport
 // during a transition. Never construct the 3D room or zooming wall on touch.
 const [compact]=useState(()=>window.matchMedia("(any-pointer: coarse), (max-width: 980px), (max-height: 560px)").matches||navigator.maxTouchPoints>0)
 const [phase,setPhase]=useState<Phase>("loading")
 const [failed,fail]=useState(false),[attempt,retry]=useState(0)
 const room=useRef<HTMLImageElement>(null),foyer=useRef<HTMLImageElement>(null)
 const returning=phase==="back",crossing=returning||phase==="out"
 const busy=phase!=="inside"||failed
 const arrive=useCallback(()=>{setHall(true);choose(0)},[])
 const settle=useCallback(()=>{
  if(crossing){setHall(!returning);choose(0)}
  setPhase("inside")
 },[crossing,returning])
 const enter=useCallback(()=>setPhase("entering"),[])
 useEffect(()=>{
  if(failed||(phase!=="loading"&&phase!=="waiting"))return
  const target=phase==="waiting"&&!hall?foyer.current:room.current
  if(!target)return
  // Keep the previous view until the new pixels are ready. Ignore an old
  // decode when the phone turns, the dialog closes or the visitor retries.
  let cancelled=false
  const timer=window.setTimeout(()=>fail(true),15000)
  target.decode().then(()=>{
   if(cancelled)return
   if(window.matchMedia(reducedMotion).matches){
    if(phase==="waiting"){setHall(!hall);choose(0)}
    setPhase("inside")
   }else if(phase==="waiting")setPhase(hall?"back":"out")
   else setPhase("opening")
  },()=>{if(!cancelled)fail(true)})
  return ()=>{cancelled=true;clearTimeout(timer)}
 },[phase,hall,attempt,failed,format])
 useEffect(()=>{
  if(compact||id!==1||phase!=="inside"||hall||window.matchMedia(reducedMotion).matches)return
  const files=passageFiles(fire).map(src=>{const img=new Image();img.fetchPriority="low";img.src=src;return img})
  return ()=>{files.length=0}
 },[id,phase,hall,fire,compact])
 useEffect(()=>{
  // animationend can be cancelled by system settings or a backgrounded tab.
  if(!returning&&!(compact&&phase==="out"))return
  const fallback=window.setTimeout(settle,returning?500:1600)
  return ()=>window.clearTimeout(fallback)
 },[phase,returning,compact,settle])
 const details=points(id,fire,hall)
 const count=details.length
 const move=useCallback((d:number)=>choose(n=>(n+d+count)%count),[count])
 const swipe=useSwipe(move)
 function visit(next:number){select(next);choose(0);setHall(false)}
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(e.key!=="ArrowRight"&&e.key!=="ArrowLeft")return
   if(crossing||phase==="entering"){settle();return}
   if(!busy)move(e.key==="ArrowRight"?1:-1)
  }
  window.addEventListener("keydown",key)
  return ()=>window.removeEventListener("keydown",key)
 },[move,phase,busy,crossing,settle])
 const sauna=roomFiles(false,id,fire)[format],entry=roomFiles(true,id,fire)[format]
 const alt="Utsikten från lavarna i "+modelName(id)+" med "+(fire?"vedkamin":"elaggregat")+(id===1?". Genom den inre glasdörren syns ytterdörren i samma fasad som panoramafönstret, till höger om fönstret.":"")
 const jump=hall?"Till bastun":"Se förrum"
 const opening=phase==="opening"||phase==="entering"
 const starting=phase==="loading"||opening
 const state=phase==="entering"?"entering":starting?"loading":"inside"
 const stageEvents=phase==="entering"||crossing?{onClick:settle}:busy?{}:swipe
 return <Modal close={close} dismissOnBackdrop={false} label="Kliv in i bastun" style={"tour "+state+(failed?" failed":phase==="waiting"?" waiting":"")}>
  <div className={"visit model-"+id+(compact?" compact":"")+(hall?" foyer":"")+(crossing?" crossing":"")+(returning?" returning":"")}>
   <div className="visit-stage" {...stageEvents}>
    {phase==="out"&&!compact&&<Passage fire={fire} arrive={arrive} finish={settle}/>}
    <div className="room-scene" onAnimationEnd={e=>{
     if(e.target===e.currentTarget&&returning)settle()
     if(e.animationName==="turn-into-foyer"&&phase==="out")settle()
    }}>
     <picture className="sauna-photo" aria-hidden={hall} key={"room-"+attempt}>
      <img className="room-image" ref={room} src={sauna} alt={alt} fetchPriority="high" onError={()=>{if(!hall)fail(true)}}/>
     </picture>
     {id===1&&!starting&&<picture className="foyer-photo" aria-hidden={!hall} key={"foyer-"+attempt}>
      <img className="room-image" ref={foyer} src={entry} alt="Förrummet med tänd spotlight, sittbänk och glasdörr till höger" fetchPriority={hall||phase==="waiting"?"high":"low"} onError={()=>{if(hall)fail(true)}}/>
     </picture>}
    </div>
    <div className="visit-light"/>
   </div>
   {opening&&<Doorway model={start} compact={compact} ready={enter} photo={openingPhoto??picture(cover(models[start-1],metal,startFire,brown,night))} metal={metal} finish={settle}/>}
   <div inert={busy}>
    <div className="visit-head">
     <div className="visit-mark">Scandica Sauna <span>Visualisering</span></div>
     <div className="visit-options model-view" role="group" aria-label="Välj bastu">
      {models.map(m=><button key={m.id} aria-pressed={id===m.id} onClick={()=>visit(m.id)}>{shortModelName(m.id)}</button>)}
     </div>
     <div className="visit-options heating-view" role="group" aria-label="Välj värmekälla">
      <button aria-pressed={!fire} onClick={()=>{heat(false);setHall(false);choose(1)}}><Zap size={17}/>El</button>
      <button aria-pressed={fire} onClick={()=>{heat(true);setHall(false);choose(1)}}><Flame size={17}/>Ved</button>
     </div>
    </div>
    <div className="visit-points">
     {details.map((d,i)=><button onClick={()=>choose(i)} key={i} style={placement(d)} aria-label={d.name} aria-pressed={i===detail} className={"spot spot-"+i+(d.outlet?" outlet-spot":"")}><Plus aria-hidden="true"/></button>)}
     {id===1&&<button className="room-jump" aria-label={jump} onClick={()=>setPhase("waiting")}><span><Plus size={19}/></span>{jump}<ArrowRight size={16}/></button>}
    </div>
    <div className="visit-info">
     <div className="visit-text">
      <p className="visit-meta">{shortModelName(id)} &nbsp;·&nbsp; {hall?"Förrum":models[id-1].heading}<span> · Visualisering</span></p>
      <div className="visit-descriptions" aria-live="polite" aria-atomic="true">
       {details.map((d,i)=><div key={i} aria-hidden={i!==detail}><h2>{d.name}</h2><p>{d.text}</p></div>)}
      </div>
     </div>
     <div className="visit-actions">
      <Controls step={move} label="detalj"/>
      {onSelect?<button className="pill light" onClick={()=>onSelect(id,fire)}>Välj {shortModelName(id)}</button>:<a className="pill light" href={productUrl(id,metal,fire,brown)}>Visa {shortModelName(id)}</a>}
     </div>
    </div>
   </div>
  </div>
  {failed&&<div className="tour-error" role="alert">
   <p>Bilden kunde inte laddas.</p>
   <button className="pill light" onClick={()=>{fail(false);retry(n=>n+1)}}>Försök igen</button>
  </div>}
 </Modal>
}
