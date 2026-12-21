"use client"
import {useEffect,useRef,useState,type ReactNode} from "react"
import {openedInquiry} from "./measurement"
import {Check} from "lucide-react"
import {useNight} from "./lighting"
import {Modal,Switcher,Colours,PhoneLink,Heating,SelectionPrice} from "./common"
import {Accessories} from "./accessories"
import {configuration,extrasTotal,type Counts} from "@/lib/options"
import {colourName,cover,finishName,heatName,mail,modelName,shortModelName,models,money,picture,metalSupplement,woodSupplement,type Model} from "@/lib/saunas"
import {send} from "@/lib/shop"
import "./inquiry.css"

type Selection={m:Model,metal:boolean,fire:boolean,brown:boolean,counts:Counts}
export function Request({m,metal,fire,brown,counts,close,children}:{close:()=>void,children?:ReactNode}&Selection){
 const night=useNight()
 const [status,setStatus]=useState(""),[receipt,done]=useState(""),key=useRef(""),lastPayload=useRef("")
 const config=configuration(brown,counts), extras=extrasTotal(config)
 const selection={m,metal,fire,extras}
 const custom=!!children&&!receipt
 const modalTop=useRef<HTMLDivElement>(null)
 useEffect(openedInquiry,[])
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();if(status==="wait"||receipt)return
  const fields=Object.fromEntries(new FormData(e.currentTarget))
  setStatus("wait")
  try{
   const enquiry={action:"request",...fields,model:m.id,metal,fire,brown,counts}
   const payload=JSON.stringify(enquiry)
   if(payload!==lastPayload.current){
    key.current=crypto.randomUUID()
    lastPayload.current=payload
   }
   const result=await send({...enquiry,key:key.current})
   done(result.id);modalTop.current?.closest("dialog")?.scrollTo(0,0)
  }catch(err){setStatus((err as Error).message)}
 }
 return <Modal label="Offertförfrågan" close={close} style={custom?"inquiry quick-inquiry":"inquiry"}>
 <div ref={modalTop}><p className="kicker">{receipt?"Förfrågan mottagen":custom?"Scandica Sauna":"Personlig offert"}</p><h2>{receipt?"Tack för din förfrågan!":custom?"Begär offert":"Få pris med frakt"}</h2></div>
 <div className={custom?"inquiry-columns":""}>
 {custom&&<fieldset className="inquiry-options" disabled={status==="wait"}>{children}</fieldset>}
 <div>
 {custom?<div className="quick-total" aria-live="polite"><SelectionPrice {...selection}/></div>:<div className="selected-product"><img src={picture(cover(m,metal,fire,brown,night))} alt="" style={{objectPosition:metal&&m.id===1?"94%":"center"}}/><div><strong>{modelName(m.id)}</strong><p>{finishName(metal)} · {colourName(brown)} · {heatName(fire)}</p><SelectionPrice {...selection}/></div></div>}
 {!custom&&(fire||config.items.length>0)&&<div className="quote-lines">
  <b>Val som ingår i priset</b>
  {fire&&<p><span>Vedkamin med skorstenspaket</span><span>{money(woodSupplement)}</span></p>}
  {config.items.map(o=><p key={o.label}><span>{o.qty>1?o.qty+" × ":""}{o.label}</span><span>{money(o.price*o.qty)}</span></p>)}</div>}
 {receipt?<div className="success" role="status"><p>Din referens är <b>{receipt}</b>. Spara den gärna. Vi återkommer med besked om din bastu, tillval och leverans. Du har inte gjort en bindande beställning.</p><button className="pill dark" onClick={close}>{children?"Stäng":"Tillbaka till bastun"}</button></div>:
 <form method="post" className="shopform" onSubmit={submit}>
 <fieldset className="inquiry-fields" disabled={status==="wait"}>
 <p>Vi återkommer med totalpris inklusive frakt och besked om leveranstid. Förfrågan är kostnadsfri och inte bindande.</p>
 <div className="two-fields"><label>Namn<input name="name" autoComplete="name" required maxLength={90} minLength={2}/></label>
 <label>Postnummer för leverans<input name="zip" placeholder="123 45" autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{3} ?[0-9]{2}" title="Ange fem siffror" maxLength={6} required/></label></div>
 <div className="two-fields"><label>E-post<input required autoComplete="email" name="email" type="email" maxLength={220}/></label>
 <label>Telefon<input name="phone" type="tel" autoComplete="tel" minLength={7} maxLength={26} required/></label></div>
 <label>Önskemål (valfritt)<textarea rows={3} name="message" maxLength={1400} placeholder="Önskat leveransdatum eller något om platsen …"/></label>
 <label className="fieldguard" aria-hidden="true">Företagets webbadress<input tabIndex={-1} autoComplete="off" name="website"/></label>
 <small>Vi använder uppgifterna för din förfrågan. <a className="text-link" href="/integritet" target="_blank" rel="noopener">Så hanterar vi personuppgifter</a></small>
 {status&&status!=="wait"&&<p className="error" role="alert">{status} Kontakta oss på <PhoneLink className="inline-phone"/> eller <a className="text-link" href={"mailto:"+mail}>{mail}</a>.</p>}
 <button type="submit" className="pill dark" disabled={status==="wait"}>{status==="wait"?"Skickar …":"Skicka offertförfrågan"}</button></fieldset></form>}
 </div></div>
 </Modal>
}

export function HomeRequest({initial,close}:{initial:Pick<Selection,"m"|"metal"|"brown">,close:()=>void}){
 const night=useNight()
 const [m,choose]=useState(initial.m),[metal,change]=useState(initial.metal)
 const [brown,tint]=useState(initial.brown),[fire,heat]=useState(false)
 const [counts,update]=useState<Counts>({})
 return <Request m={m} metal={metal} fire={fire} brown={brown} counts={counts} close={close}>
  <div className="quick-models" role="group" aria-label="Bastumodell">
   {models.map(option=><button type="button" key={option.id} aria-pressed={option.id===m.id} onClick={()=>choose(option)}>
    <img alt="" src={picture(cover(option,metal,fire,brown,night))} style={{objectPosition:metal&&option.id===1?"94%":"center"}}/>
    {option.id===m.id&&<i><Check size={14}/></i>}
    <strong>{shortModelName(option.id)}</strong><small>{option.heading}</small>
   </button>)}
  </div>
  <div className="config quick-config">
   <div className="opt-title">Fasad<span>{metal?"+"+money(metalSupplement):"Standard"}</span></div>
   <Switcher metal={metal} setMetal={change}/>
   <Colours metal={metal} brown={brown} onChange={tint}/>
   <Heating fire={fire} onChange={heat}/>
   <Accessories counts={counts} update={update}/>
  </div>
 </Request>
}
