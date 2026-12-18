"use client"
import {useState} from "react"
import {Header,Footer,PhoneLink,ContactDetails} from "@/app/common"
import {contactLine,saveReceipt,send,time} from "@/lib/shop"
import {mail} from "@/lib/saunas"
export default function Page(){
 const [done,set]=useState({id:"",txt:""}),[status,write]=useState("")
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(status==="wait")return
  const fields=Object.fromEntries(new FormData(e.currentTarget))
  write("wait")
  try{
   const r=await send({action:"withdraw",...fields})
   const txt=["Scandica Sauna · Mottagningsbevis",r.id,time(r.created)+" (svensk tid)","Vi har tagit emot ditt meddelande om att du vill ångra köpet av en bastu.", "Beställning: "+fields.ref,fields.name,fields.email,"Beviset bekräftar mottagandet. Vi kontaktar dig om nästa steg.",contactLine].join("\n\n")
   set({id:r.id,txt});write("");saveReceipt(r.id,txt);window.scrollTo(0,0)
  }catch(err){write((err as Error).message)}
 }
 return <><Header/><main id="innehall" className="narrow section stack"><p className="kicker">Kundservice</p>
 {done.id?<><h1>Ångermeddelande mottaget</h1><p role="status" className="pre">{done.txt.slice(0,-contactLine.length)}<ContactDetails/></p><button className="pill dark" onClick={()=>saveReceipt(done.id,done.txt)}>Spara mottagningsbevis</button></>:
 <><h1>Ångra köp</h1><p>Ange uppgifterna från din beställning. Du får ett daterat mottagningsbevis direkt på sidan och som en textfil. Vi kontaktar dig om hanteringen av returen.</p>
 <form method="post" onSubmit={submit} className="shopform">
 <label>Namn<input required minLength={2} maxLength={90} autoComplete="name" name="name"/></label>
 <label>Ordernummer eller beskrivning av köpet<input name="ref" required minLength={3} maxLength={80}/></label>
 <label>E-post<input type="email" name="email" autoComplete="email" required maxLength={220}/></label>
 <label className="fieldguard" aria-hidden="true">Webbplats<input name="website" tabIndex={-1} autoComplete="off"/></label>
 {status&&status!=="wait"&&<p role="alert" className="error">{status}</p>}
 <button type="submit" className="pill dark" disabled={status==="wait"}>Bekräfta att jag ångrar köpet</button>
 </form><p>Du kan också mejla <a href={"mailto:"+mail} className="text-link">{mail}</a> eller ringa <PhoneLink className="inline-phone"/>. <a href="/kopvillkor" className="text-link">Läs om ångerrätt</a>.</p></>}
 </main><Footer/></>
}
