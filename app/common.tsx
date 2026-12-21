"use client"
import {useEffect,useRef,useState, type ReactNode} from 'react'
import {Phone,Menu,X,ChevronDown,ChevronLeft,ChevronRight,Check,Plus,Mail,Flame,Zap} from "lucide-react"
import {useNight} from "./lighting"
import {cover,models,modelName,call,phone,mail,productUrl,picture,colourName,money,woodSupplement,cost,saving,type Model} from '@/lib/saunas'

export function Brand(){
return <a className="brand" href="/" aria-label="Scandica Sauna, startsida"><svg width="48" height="48" viewBox="0 0 52 50" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true"><path d="M12 35C25 21 5 20 17 7M24 35C39 19 14 17 29 2M36 35C49 21 29 20 41 7M4 42H48M10 48H42"/></svg><span>SCANDICA<small>SAUNA</small></span></a>
}
export function PhoneLink({className="",prefix=""}:{className?:string,prefix?:ReactNode}){
return <a className={"phone "+className} href={call} aria-label={"Ring Christer T-Juneborg på "+phone}><Phone size={17} strokeWidth={1.7}/><span>{prefix}{phone}</span><img className="portrait" src={picture("christer")} alt="" width="36" height="36"/></a>
}
export function Header({home=false,onRequest}:{home?:boolean,onRequest?:()=>void}){
const night=useNight()
const [past,setPast]=useState(false),[drop,show]=useState(false),[menu,toggle]=useState(false)
useEffect(()=>{
 const scroll=()=>setPast(window.scrollY>56)
 scroll();window.addEventListener('scroll',scroll,{passive:true})
 const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){show(false);toggle(false)}}
 function outside(e:Event){if(!(e.target as HTMLElement)?.closest('.nav-item')) show(false)}
 document.addEventListener('keydown',key);document.addEventListener('click',outside)
 return ()=>{window.removeEventListener('scroll',scroll);document.removeEventListener('click',outside);document.removeEventListener('keydown',key)}
},[])
useEffect(()=>{if(menu){document.body.classList.add('nav-open');return ()=>document.body.classList.remove('nav-open')}},[menu])
const links=<><a href="/#guide">Bastuguiden</a><a href="/#fragor">Vanliga frågor</a><a href="/#kontakt">Kontakt</a></>
return <>
 <a className="skip" href="#innehall">Till innehållet</a>
 {!home&&<div className="spacer"/>}
 <header className={`top ${(home&&!past&&!menu)?"transparent":""} ${menu?"opened":""}`}>
 <div className={onRequest?"bar limit home-bar":"bar limit"}><Brand/>
 <nav className="desktop" aria-label="Huvudmeny">
 <div className="nav-item">
 <button className="models-link" onClick={()=>show(!drop)} aria-expanded={drop}>Våra bastumodeller <ChevronDown size={16}/></button>
 {drop&&<div className="dropdown" onClick={()=>show(false)}>{models.map(m=><a key={m.id} href={productUrl(m.id)}><img alt="" src={picture(cover(m,false,false,false,night))}/><span>{modelName(m.id)}<small>{m.heading} · {m.area} m²</small></span></a>)}<a href="/#modeller">Jämför alla modeller</a><a href="/#visning">Se bastun i Ullared</a></div>}
 </div>{links}</nav>
 <div className="bar-actions"><PhoneLink/>
 {onRequest&&<button type="button" className="pill header-quote" aria-haspopup="dialog" onClick={()=>{toggle(false);show(false);onRequest()}}>Begär offert</button>}
 <button aria-label={menu?"Stäng meny":"Öppna meny"} className="menu-toggle" onClick={()=>toggle(!menu)} aria-expanded={menu}>{menu?<X/>:<Menu/>}</button></div>
 </div>
 {menu&&<nav aria-label="Mobilmeny" onClick={()=>toggle(false)} className="mobile-nav"><a href="/#modeller">Våra bastumodeller</a>{models.map(m=><a className="small-product" key={m.id} href={productUrl(m.id)}><img alt="" src={picture(cover(m,false,false,false,night))}/>{modelName(m.id)}</a>)}<a href="/#visning">Se bastun i Ullared</a>{links}<PhoneLink/></nav>}
 </header>
 </>
}
export function Modal({close,children,label,style="",dismissOnBackdrop=true}:{close:()=>void,children:ReactNode,label:string,style?:string,dismissOnBackdrop?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current!;el.showModal();document.body.classList.add('modal-open');return ()=>{el.close();document.body.classList.remove('modal-open')}},[])
 return <dialog aria-label={label} ref={ref} className={"modal "+style} onCancel={close} onClick={e=>{if(dismissOnBackdrop&&e.target===ref.current)close()}}><div className="modal-body"><button className="round close" aria-label="Stäng" onClick={close}><X size={21}/></button>{children}</div></dialog>
}
export function Heating({fire,onChange}:{fire:boolean,onChange:(fire:boolean)=>void}){
 return <>
  <div className="opt-title">Värmekälla</div>
  <div className="heating" role="group" aria-label="Värmekälla">
   <button type="button" aria-pressed={!fire} onClick={()=>onChange(false)}><Zap/><span>Elaggregat<small>Ingår</small></span></button>
   <button type="button" aria-pressed={fire} onClick={()=>onChange(true)}><Flame/><span>Vedeldad<small>+{money(woodSupplement)}</small></span></button>
  </div>
 </>
}
type PriceProps={m:Model,metal:boolean,fire?:boolean,extras?:number}
export function ModelPrice({m,metal,fire=false,extras=0}:PriceProps){
 const amount=cost(m,metal,fire)+extras
 const discount=saving(m)
 if(!discount)return <strong>{money(amount)}</strong>
 return <span className="winter-pair">
  <span><span className="price-label">Tidigare lägsta pris</span><s>{money(amount+discount)}</s></span>
  <span><span className="price-label">Vinterpris</span><strong>{money(amount)}</strong></span>
 </span>
}
export function SelectionPrice(props:PriceProps){
 const discount=saving(props.m)
 return <span className="selection-price">
  <ModelPrice {...props}/>
  <small>{discount>0&&<>Du sparar {money(discount)} · </>}inkl. moms</small>
 </span>
}
export function Switcher({metal,setMetal}:{metal:boolean,setMetal:(v:boolean)=>void}){
 return <div className="switcher" role="group" aria-label="Fasad">{[false,true].map(pl=><button key={String(pl)} aria-pressed={pl===metal} onClick={()=>setMetal(pl)}><span className={pl?"finish metal":"finish"} aria-hidden="true"/>{pl?'Falsad plåt':'Träpanel'}{metal===pl&&<Check size={17}/>}</button>)}</div>
}
export function Colours({brown,onChange,metal}:{brown:boolean,onChange:(v:boolean)=>void,metal:boolean}){
 return <div className="colours" role="group" aria-label={metal?"Träfärg på fronten":"Träfärg på fasaden"}>
  {[false,true].map(c=><button type="button" key={String(c)} onClick={()=>onChange(c)} aria-pressed={brown===c}>
   <i className={c?"swatch brown":"swatch"} aria-hidden="true"/>{colourName(c)}
  </button>)}
 </div>
}
export function Controls({step,label="bild"}:{step:(dir:number)=>void,label?:string}){
return <div className="controls"><button aria-label={"Föregående "+label} className="round" onClick={()=>step(-1)}><ChevronLeft/></button><button aria-label={"Nästa "+label} className="round" onClick={()=>step(1)}><ChevronRight/></button></div>
}
export function useSwipe(step:(dir:number)=>void){
 const start=useRef<number[]>([])
 return {onTouchStart:(e:React.TouchEvent)=>{start.current=[e.touches[0].clientX,e.touches[0].clientY]},onTouchEnd:(e:React.TouchEvent)=>{const dx=e.changedTouches[0].clientX-start.current[0],dy=e.changedTouches[0].clientY-start.current[1];if(Math.abs(dx)>55&&Math.abs(dy)<Math.abs(dx)*.7)step(dx>0?-1:1)}}
}
export function Info({title,children}:{title:string,children:ReactNode}){
 return <details className="fold"><summary>{title}<Plus/></summary><div>{children}</div></details>
}
export function ContactDetails(){
 return <>Scandica Sauna · <PhoneLink className="inline-phone"/> · <a className="text-link" href={"mailto:"+mail}>{mail}</a></>
}
export function Footer(){
return <footer id="kontakt">
 <div className="limit">
 <div className="contact">
 <div><p className="kicker">Personlig rådgivning</p><h2>Prata bastu med oss.</h2><p>Vi hjälper dig med modell, placering och leverans.</p></div>
 <div className="contact-actions"><strong>Christer T-Juneborg, VD</strong><PhoneLink className="pill light"/><a href={"mailto:"+mail}><Mail size={18}/>{mail}</a></div>
 </div>
 <div className="foot-cols"><div><Brand/></div>
 <div><strong>Våra bastumodeller</strong>{models.map(m=><a key={m.id} href={productUrl(m.id)}>{modelName(m.id)}</a>)}</div>
 <div><strong>Hjälp inför köpet</strong><a href="/#material">Material och isolering</a><a href="/#guide">Bastuguiden</a><a href="/#fragor">Vanliga frågor</a><a href="/kopvillkor">Köpvillkor och leverans</a></div>
 <div><strong>Kundservice</strong><a href="/#visning">Se bastun i Ullared</a><a href="/angra">Ångra köp</a><a href="/integritet">Integritet</a><a href={"mailto:"+mail}>Kontakta oss</a></div>
 </div>
 <div className="footnote">© Scandica Sauna · <a className="text-link" href="https://se.trustpilot.com/review/scandicasauna.se">Trustpilot</a>a></div>
 </div>
</footer>
}
