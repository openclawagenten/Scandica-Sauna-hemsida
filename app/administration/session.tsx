"use client"

import {useRef,useState,type FormEvent} from "react"
import {send} from "@/lib/shop"

export function Login(){
 const field=useRef<HTMLInputElement>(null)
 const [pending,setPending]=useState(false)
 const [error,setError]=useState("")
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault()
  const key=field.current?.value.trim()
  if(pending||!key)return
  setPending(true)
  setError("")
  try{
   await send({action:"login",key})
   window.location.reload()
  }catch{
   setError("Det gick inte att logga in. Kontrollera din inloggningsnyckel och försök igen.")
   setPending(false)
   field.current?.focus()
  }
 }
 return <form className="shopform" method="post" onSubmit={submit}>
  <p>Logga in för att testa offertmejl och följa beställningar. Här ser du alla sparade förfrågningar även när ett mejl dröjer.</p>
  <label>Inloggningsnyckel
   <input ref={field} type="password" autoComplete="current-password" spellCheck={false} required/>
  </label>
  {error&&<p role="alert" className="error">{error}</p>}
  <button className="pill dark" disabled={pending}>{pending?"Loggar in …":"Logga in"}</button>
 </form>
}

export function Logout(){
 const [pending,setPending]=useState(false)
 const [error,setError]=useState(false)
 async function leave(){
  setPending(true)
  setError(false)
  try{
   await send({action:"logout"})
   window.location.replace("/administration")
  }catch{
   setPending(false)
   setError(true)
  }
 }
 return <div style={{marginBottom:24}}>
  <button className="text-link" type="button" disabled={pending} onClick={leave}>{pending?"Loggar ut …":"Logga ut"}</button>
  {error&&<p role="alert" className="error">Det gick inte att logga ut. Kontrollera din anslutning och försök igen.</p>}
 </div>
}
