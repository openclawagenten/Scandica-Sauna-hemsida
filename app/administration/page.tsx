"use client"

import {useEffect,useState} from "react"
import {Header} from "@/app/common"
import {Login,Logout} from "./session"
import {MailPause} from "./alerts"
import Inbox from "./inbox"

type State="checking"|"seller"|"guest"|"offline"

export default function Page(){
 const [state,setState]=useState<State>("checking")
 useEffect(()=>{
  let request:AbortController|undefined
  async function check(){
   request?.abort()
   const current=request=new AbortController()
   try{
    const response=await fetch("/api/butik",{
     method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",
     body:JSON.stringify({action:"session"}),signal:current.signal
    })
    if(!response.ok)throw Error()
    const result=await response.json() as {authenticated:boolean}
    if(!current.signal.aborted)setState(result.authenticated===true?"seller":"guest")
   }catch{
    if(!current.signal.aborted)setState("offline")
   }
  }
  function restore(e:PageTransitionEvent){if(e.persisted)check()}
  function visible(){if(!document.hidden)check()}
  check()
  window.addEventListener("pageshow",restore)
  document.addEventListener("visibilitychange",visible)
  return ()=>{
   request?.abort()
   window.removeEventListener("pageshow",restore)
   document.removeEventListener("visibilitychange",visible)
  }
 },[])
 return <><Header/><main id="innehall" className={(state==="seller"?"limit":"narrow")+" admin section"}>
  <p className="kicker">Scandica Sauna · Säljare</p>
  {state==="seller"?<><Logout/><MailPause><Inbox/></MailPause></>:<>
   <h1>Privat säljarvy</h1>
   {state==="guest"?<Login/>:state==="checking"?<p role="status">Kontrollerar inloggningen …</p>:<>
    <p role="alert">Det gick inte att kontrollera inloggningen.</p>
    <button className="pill dark" onClick={()=>window.location.reload()}>Försök igen</button>
   </>}
  </>}
 </main></>
}
