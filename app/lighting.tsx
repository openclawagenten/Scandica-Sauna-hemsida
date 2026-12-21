"use client"
import {createContext,useContext,useEffect,useRef,useState,type ReactNode,type ComponentProps} from "react"
import {Sun,Moon} from "lucide-react"

const Lighting=createContext({night:true,toggle:()=>{}})
const storageKey="scandica.visningsljus"
export function LightingProvider({children}:{children:ReactNode}){
 const [night,set]=useState(true)
 useEffect(()=>{
  function restore(){
   try{set(sessionStorage.getItem(storageKey)!=="dag")}catch{}
  }
  restore()
  window.addEventListener("pageshow",restore)
  return ()=>window.removeEventListener("pageshow",restore)
 },[])
 function toggle(){
  set(!night)
  try{sessionStorage.setItem(storageKey,night?"dag":"kvall")}catch{}
 }
 return <Lighting.Provider value={{night,toggle}}>{children}</Lighting.Provider>
}
export function useNight(){return useContext(Lighting).night}
export function LightSwitch(){
 const {night,toggle}=useContext(Lighting)
 return <button type="button" className="light-toggle" role="switch" aria-label="Kvällsvy" aria-checked={night} title={night?"Visa dagbilder":"Visa kvällsbilder"} onClick={toggle}>
  <Sun size={20} aria-hidden="true"/><Moon size={19} aria-hidden="true"/>
 </button>
}

// The Christmas scene observes the daylight element from the first frame.
// Keep it in place without fetching a second photo until daylight is requested.
const transparent="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
export function LightPair({day,dusk,alt,first=false,priority=false}:{
 day:string,dusk:string,alt:string,first?:boolean,priority?:boolean
}){
 const night=useNight()
 const [dayReady,ready]=useState("")
 const [failedNight,fail]=useState("")
 const daylight=useRef<HTMLImageElement>(null)
 const evening=useRef<HTMLImageElement>(null)
 const wantDay=!night||failedNight===dusk
 const showDay=wantDay&&dayReady===day
 const loadDay=wantDay||dayReady===day
 // An image served from cache may finish before React attaches the load handler.
 useEffect(()=>{
  const d=daylight.current,n=evening.current
  if(loadDay&&d?.complete)ready(d.naturalWidth?day:"")
  if(n?.complete)fail(n.naturalWidth?"":dusk)
 },[day,dusk,loadDay])
 return <span role="img" aria-label={alt} className="light-pair">
  <img ref={evening} src={dusk} alt={alt} data-visible={!showDay} loading={first?"eager":"lazy"}
   fetchPriority={first&&night?"high":"auto"} onError={()=>fail(dusk)} onLoad={()=>fail("")}/>
  {dusk==="/bilder/ett-plat.webp"&&<img src="/bilder/ett-skylt.png" alt="" loading={first?"eager":"lazy"}/>}
  <img ref={daylight} src={loadDay?day:transparent} alt={loadDay?alt:""} data-visible={showDay} className="daylight" loading={priority&&wantDay?"eager":"lazy"}
   fetchPriority={priority&&wantDay?"high":"low"} onLoad={()=>ready(loadDay?day:"")} onError={()=>ready("")}/>
 </span>
}

// Keep the last complete photograph in view until the new selection has loaded.
export function Scene({src,...props}:ComponentProps<"img">&{src:string}){
 const [shown,show]=useState(src)
 const [loaded,ready]=useState("")
 const swapping=src!==shown
 const visible=swapping&&loaded===src
 useEffect(()=>{
  if(!visible)return
  const swap=setTimeout(()=>{show(src);ready("")},490)
  return ()=>clearTimeout(swap)
 },[src,visible])
 return <>
  <img {...props} src={shown}/>
  {swapping&&<img {...props} src={src} key={src} alt="" aria-hidden="true" data-blend={visible?"visible":"loading"} onLoad={()=>ready(src)}/>}
 </>
}
