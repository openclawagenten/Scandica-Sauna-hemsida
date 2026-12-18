"use client"
import {useCallback,useEffect,useState,type CSSProperties} from "react"
import {Plus,ArrowRight,Flame,Zap} from "lucide-react"
import {doubleOutlet} from "@/lib/options"
import {models,picture,cover,productUrl,money} from "@/lib/saunas"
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
   text:fire?"Se elden genom glasluckan. Vedkamin med skorstenspaket finns som tillval till alla tre modeller.":"Elaggregatet på 9 kW med Wi-Fi ingår. Stenarna lagrar värme och ger ånga när du öser på vatten.",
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
 const night=useNight()
 const [id,select]=useState(start), [detail,choose]=useState(0), [hall,setHall]=useState(false),[fire,heat]=useState(startFire)
 const [phase,setPhase]=useState<"loading"|"entering"|"inside">("loading")
 const [toHall,setPassage]=useState<boolean|null>(null)
 const crossing=toHall!==null, returning=toHall===false
 const arrive=useCallback(()=>{if(toHall!==null){setHall(toHall);choose(0)}},[toHall])
 const settle=useCallback(()=>{arrive();setPassage(null)},[arrive])
 // Only reveal the stationary sauna once the foyer has blurred out.
 useEffect(()=>{
  if(!returning)return
  // Recover if the animation is cancelled (e.g. motion settings change).
  const fallback=window.setTimeout(settle,500)
  return ()=>window.clearTimeout(fallback)
 },[returning,settle])
 function cross(){
  if(crossing){settle();return}
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){visit(1,!hall);return}
  setPassage(!hall)
 }
 useEffect(()=>{
  if(id!==1||phase!=="inside"||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return
  const files=passageFiles(fire).map(src=>{const img=new Image();img.fetchPriority="low";img.src=src;return img})
  return ()=>{files.length=0}
 },[id,phase,fire])
 const enter=useCallback(()=>setPhase("entering"),[])
 const finish=useCallback(()=>setPhase("inside"),[])
 const details=points(id,fire,hall)
 const count=details.length
 const move=useCallback((d:number)=>choose(n=>(n+d+count)%count),[count])
 const swipe=useSwipe(move)
 function visit(next:number,foyer=false){select(next);choose(0);setHall(foyer)}
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{
   if(crossing){
    if(["Tab","ArrowLeft","ArrowRight","Enter"," "].includes(e.key)){e.preventDefault();settle()}
    return
   }
   if(e.key==="ArrowRight")move(1)
   if(e.key==="ArrowLeft")move(-1)
   if(["Tab","ArrowLeft","ArrowRight"].includes(e.key))finish()
  }
  window.addEventListener("keydown",key)
  return ()=>window.removeEventListener("keydown",key)
 },[move,finish,crossing,settle])
 const {wide:photo,tall:portrait}=roomFiles(hall,id,fire)
 const alt=hall?"Förrummet med tänd spotlight, sittbänk och glasdörr till höger":"Utsikten från lavarna i Scandica Sauna "+id+" med "+(fire?"vedkamin":"elaggregat")+(id===1?". Genom den inre glasdörren syns ytterdörren i samma fasad som panoramafönstret, till höger om fönstret.":"")
 const jump=hall?"Till bastun":"Se förrum"
 return <Modal close={close} label="Kliv in i bastun" style={"tour "+phase}>
  <div className={"visit model-"+id+(hall?" foyer":"")+(crossing?" crossing":"")+(returning?" returning":"")} onPointerDown={phase!=="inside"?finish:undefined}>
   <div className="visit-stage" {...crossing?{onClick:settle}:swipe}>
    {toHall&&<Passage fire={fire} arrive={arrive} finish={settle}/>}
    <picture className="room-scene" onAnimationEnd={returning?settle:undefined}>
     <source media="(max-aspect-ratio: 5/4)" srcSet={portrait}/>
     <img className="room-image" src={photo} alt={alt} fetchPriority="high"/>
    </picture>
    <div className="visit-light"/>
   </div>
   {phase!=="inside"&&<Doorway model={start} photo={openingPhoto??picture(cover(models[start-1],metal,startFire,brown,night))} metal={metal} ready={enter} finish={finish}/>}
   <div className="visit-head">
    <div className="visit-mark">Scandica Sauna <span>Visualisering</span></div>
    <div className="visit-options model-view" role="group" aria-label="Välj bastu">
     {models.map(m=><button key={m.id} aria-pressed={id===m.id} onClick={()=>visit(m.id)}>Sauna {m.id}</button>)}
    </div>
    <div className="visit-options heating-view" role="group" aria-label="Välj värmekälla">
     <button aria-pressed={!fire} onClick={()=>{heat(false);setHall(false);choose(1)}}><Zap size={17}/>El</button>
     <button aria-pressed={fire} onClick={()=>{heat(true);setHall(false);choose(1)}}><Flame size={17}/>Ved</button>
    </div>
   </div>
   <div className="visit-points">
    {details.map((d,i)=><button onClick={()=>choose(i)} key={i} style={placement(d)} aria-label={d.name} aria-pressed={i===detail} className={"spot spot-"+i+(d.outlet?" outlet-spot":"")}><Plus aria-hidden="true"/></button>)}
    {id===1&&<button className="room-jump" aria-label={jump} onClick={cross}><span><Plus size={19}/></span>{jump}<ArrowRight size={16}/></button>}
   </div>
   <div className="visit-info">
    <div className="visit-text">
     <p className="visit-meta">Sauna {id} &nbsp;·&nbsp; {hall?"Förrum":models[id-1].heading}<span> · Visualisering</span></p>
     <div className="visit-descriptions" aria-live="polite" aria-atomic="true">
      {details.map((d,i)=><div key={i} aria-hidden={i!==detail}><h2>{d.name}</h2><p>{d.text}</p></div>)}
     </div>
    </div>
    <div className="visit-actions">
     <Controls step={move} label="detalj"/>
     {onSelect?<button className="pill light" onClick={()=>onSelect(id,fire)}>Välj Sauna {id}</button>:<a className="pill light" href={productUrl(id,metal,fire,brown)}>Visa Sauna {id}</a>}
    </div>
   </div>
  </div>
 </Modal>
}
