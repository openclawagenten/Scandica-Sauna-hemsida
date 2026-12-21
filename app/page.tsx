"use client"
import {useState} from "react"
import {Play,Plus,Columns2,Maximize2,ChevronDown,MapPin} from "lucide-react"
import {models,modelName,shortModelName,cover,picture,money,size,questions,productUrl,saving,winterOffer,winterDiscount,woodSupplement} from "@/lib/saunas"
import {Header,Footer,Switcher,Colours,Controls,Modal,Info,ModelPrice,useSwipe} from "./common"

import {LightSwitch,LightPair,useNight} from "./lighting"
import {Tour} from "./tour"
import {guides} from "./guides"
import {Climate} from "./climate"
import {Reviews} from "./reviews"
import {Visit} from "./visit"
import {VisitPopup} from "./visit-popup"
import {HomeRequest} from "./inquiry"
import {useChristmas} from "./christmas"

const slides=["Bastu med förrum vid en insjö","Bastu med panoramafönster och sidoentré vid vattnet","Kompakt bastu med falsad plåt i en trädgård"]

function heroPhoto(index:number,night:boolean){
 return picture(models[index].id===1&&night?"ett-plat":cover(models[index],true,false,false,night))
}

function Hero({tour,active,select}:{tour:(id:number)=>void,active:number,select:React.Dispatch<React.SetStateAction<number>>}){
 const move=(d:number)=>select(n=>(n+d+slides.length)%slides.length)
 const swipe=useSwipe(move)
 const model=models[active],night=useNight()
 const christmas=useChristmas(active===0)
 return <section className="hero" data-jul={christmas.crop||undefined} aria-label="Utomhusbastur" {...swipe}>
 <div className="hero-camera">{slides.map((slide,i)=>
  <div className={`hero-pic pic${i} ${active===i?"visible":""}`} key={i} aria-hidden={i!==active}>
   <LightPair dusk={heroPhoto(i,true)} day={heroPhoto(i,false)} first={i===0} priority={active===i}
    alt={modelName(models[i].id)+" – "+slide+(night?" i skymning":" i dagsljus")}/>
  </div>
 )}</div>
 <div className="shade"/>
 {christmas.overlay}
 <div className="hero-layer limit">
 <div className="hero-copy">
 <p className="kicker">Skandinaviska utomhusbastur</p>
 <h1>Din egen bastu.<br/><em>Året om.</em></h1>
 <p className="lead">Tre isolerade modeller i skandinavisk gran.<br className="wide-break"/> Välj mellan el och ved, träpanel och falsad plåt.</p>
 <div className="hero-actions"><a className="pill light" href="#modeller">{winterOffer?"Se vinterpriserna":"Se våra modeller"}</a>
 <button className="play" onClick={()=>tour(model.id)}><span><Play size={16} fill="currentColor" strokeWidth={1}/></span>Kliv in i bastun</button></div>
 </div>
 <div className="hero-bottom">
 <div className="slide-controls"><Controls step={move} label="modell"/><div className="progress" aria-hidden="true">0{active+1}<i><b style={{width:((active+1)*100/3)+'%'}}/></i><span>03</span></div><LightSwitch/>{christmas.control}</div>
 <a className="slide-link" aria-live="polite" href={productUrl(model.id,true)}><span>{modelName(model.id)}<small>{model.area} m² &nbsp;·&nbsp; {model.heading}</small></span><i className="round"><Plus/></i></a>
 </div>
 </div></section>
}
function Collection({metal,setMetal,brown,setBrown}:{metal:boolean,setMetal:(value:boolean)=>void,brown:boolean,setBrown:(value:boolean)=>void}){
 const [compare,show]=useState(false),night=useNight()
 return <section className="collection section limit" id="modeller">
 <div className="section-head"><div className="collection-intro"><div><p className="kicker">{winterOffer?<>Spara {winterDiscount} % i vinter</>:"Tre modeller"}</p><h2>Våra bastumodeller</h2></div><LightSwitch/></div>
 <div><Switcher metal={metal} setMetal={setMetal}/><Colours metal={metal} brown={brown} onChange={setBrown}/></div></div>
 <div className="products" aria-live="polite">{models.map(m=><a key={m.id} href={productUrl(m.id,metal,false,brown)} className={"model-card card"+m.id}>
 <div className={"model-photo"+(metal&&m.id===1?" panorama":"")}>
  <LightPair dusk={metal&&!brown?heroPhoto(m.id-1,true):picture(cover(m,metal,false,brown,true))}
   day={picture(cover(m,metal,false,brown,false))}
   alt={modelName(m.id)+" – "+m.short+(night?" i kvällsljus, ":" i dagsljus, ")+(brown?"brunt":"svart")+(metal?" trä på fronten och falsad plåt":" trä runt om")}/>
 </div>
 <div className="card-title"><h3>{modelName(m.id)}</h3></div>
 <p>{m.short}</p>
 <dl className="model-dimensions">
  <div><dt>Yta</dt><dd>{m.area} m²</dd></div>
  <div><dt>Bredd</dt><dd>{m.width} m</dd></div>
  <div><dt>Djup</dt><dd>{m.depth} m</dd></div>
  <div><dt>Höjd</dt><dd>{m.height} m</dd></div>
 </dl>
 <div className="model-bottom">
  <span className="model-amount">{!winterOffer&&"Från "}<ModelPrice m={m} metal={metal}/></span>
  {winterOffer&&<span className="model-saving">Du sparar {money(saving(m))}</span>}
  <span className="model-link">Visa modell</span>
 </div>
 </a>)}</div>
 <div className="under-cards">
  <p>Moms och elaggregat ingår. Vedkamin med skorstenspaket kostar {money(woodSupplement)} extra. Frakt tillkommer.</p>
  <div className="model-actions"><button className="under-link" onClick={()=>show(true)}><Columns2 size={18}/>Jämför modellerna</button>
   <a className="under-link" href="#visning"><MapPin size={18}/>Se bastun i Ullared</a></div>
 </div>
 {compare&&<Modal close={()=>show(false)} label="Jämför modellerna" style="comparison"><p className="kicker">Scandica Sauna</p><h2>Jämför modellerna</h2>
 <div className="compare-grid">{models.map(m=><div key={m.id}><a href={productUrl(m.id,metal,false,brown)}><img alt={m.heading} src={picture(cover(m,metal,false,brown,night))} style={{objectPosition:metal&&m.id===1?"94%":"center"}}/><h3>{shortModelName(m.id)}</h3></a></div>)}</div>
 {[["Bredd × djup",...models.map(size)],["Höjd",...models.map(m=>m.height+" m")],["Entré","Förrum","Sida","Front"],["Glas","Panorama","Panorama","Delad front"],["El, 9 kW","Ingår","Ingår","Ingår"],["Vedkamin med skorstenspaket",...models.map(()=>"+"+money(woodSupplement))]].map(([label,...row])=><div key={label} className="compare-row"><b>{label}</b><div className="compare-grid">{row.map((v,i)=><span key={i}>{v}</span>)}</div></div>)}
 {[false,true].map(pl=> <div className="compare-row" key={String(pl)}><b>{pl?"Falsad plåt":"Träpanel"}, från</b>
  <div className="compare-grid">{models.map(m=><ModelPrice key={m.id} m={m} metal={pl}/>)}</div>
 </div>)}
 <p className="hint">{winterOffer&&"Överstruket pris är tidigare lägsta pris. "}Priserna inkluderar moms och elaggregat. Frakt tillkommer.</p>
 <div className="compare-grid choose">{models.map(m=><a key={m.id} href={productUrl(m.id,metal,false,brown)}>Välj {m.id}</a>)}</div>
 </Modal>}
 </section>
}
const guide=(night:boolean)=>[
 {title:"Vilken storlek passar?",alt:"Bastu 1 med panoramafönster och separat förrum",text:"Vill du kunna byta om under tak? Välj Bastu 1 med förrum. För fri utsikt på mindre yta har Bastu 2 en hel glasfront. Har du bara två meter på bredden ryms Bastu 3.",image:cover(models[0],false,false,false,night)},
 {title:"Träpanel eller falsad plåt?",alt:"Bastu 3 med liggande granpanel",text:"Granpanel runt om ger en sammanhållen träfasad. Väljer du plåt får sidorna och baksidan stående falsar, medan fronten behåller träets struktur. Välj mellan svart och brunt trä i båda utförandena.",image:cover(models[2],false,false,false,night)},
 {title:"El eller ved?",alt:"Bastu 1 med vedkamin sedd från laven",text:"Elaggregatet på 9 kW med Wi-Fi ingår. Vill du hellre elda med ved? På alla tre modeller kan du välja vedkamin med skorstenspaket för "+money(woodSupplement)+" extra.",image:"insida-1-ved"},
 {title:"Inför leverans",alt:"Bastu 2 med helglasad front och falsad plåt på sidan",text:"Mät vägen fram till platsen. Berätta om smala passager, träd och höjdskillnader när du skickar din förfrågan. Vi går igenom underlag, transport och lyft med dig och tar med kostnaderna i offerten.",image:cover(models[1],true,false,false,night)}
]
function Guide({tour}:{tour:()=>void}){
 const [item,setItem]=useState(0),selected=Math.max(0,item),entries=guide(true),current=entries[selected]
 return <>
 <section className="immerse" aria-label="Inuti bastun">
 <picture><source media="(max-width: 700px)" srcSet={picture("portrait-1")}/><img loading="lazy" width="1672" height="941" alt="Kvällsljus över sjön genom bastuns panoramafönster" src={picture("insida-1")}/></picture>
 <div><p className="kicker">{modelName(1)}</p><h2>Utsikten från <em>laven.</em></h2>
 <button onClick={tour} className="pill light"><Maximize2 size={17}/>Utforska insidan</button></div></section>
 <section className="guide limit section" id="guide"><div className="guide-image">{current.image.startsWith("insida-")?
 <img loading="lazy" src={picture(current.image)} alt={current.alt}/>:
 <LightPair dusk={picture(current.image)} day={picture(guide(false)[selected].image)} alt={current.alt}/>}</div>
 <div className="guide-text"><p className="kicker">Bastuguiden</p><h2>Hitta rätt bastu.</h2>{entries.map((g,i)=><div key={i} className="guide-option"><button aria-expanded={item===i} aria-controls={"guide-"+i} onClick={()=>setItem(item===i?-1:i)}>{g.title}<ChevronDown size={20}/></button><p id={"guide-"+i} hidden={item!==i}>{g.text}</p></div>)}
 <a className="pill dark" href="#modeller">Välj modell</a></div></section>
 <section className="faq section" id="fragor"><div className="limit"><div><p className="kicker">Inför köpet</p><h2>Vanliga frågor</h2></div>
 <div>{questions.map(([q,a,topic])=><Info title={q} key={q}><p>{a}{topic&&<> <a className="text-link" href={guides[topic].path}>{guides[topic].link}</a>.</>}</p></Info>)}</div></div></section>
 </>
}
export default function Home(){
 const night=useNight()
 const [showTour,tour]=useState(0)
 const [active,select]=useState(0),[ask,show]=useState(false)
 const [metal,setMetal]=useState(false),[brown,setBrown]=useState(false)
 return <><Header home onRequest={()=>show(true)}/><main id="innehall">
 <Hero tour={tour} active={active} select={select}/>
 <Collection metal={metal} setMetal={setMetal} brown={brown} setBrown={setBrown}/><Climate/><Reviews/><Guide tour={()=>tour(1)}/><Visit/></main><Footer/>
 <VisitPopup/>
 {ask&&<HomeRequest initial={{m:models[active],metal,brown}} close={()=>show(false)}/>}
 {showTour>0&&<Tour start={showTour} openingPhoto={heroPhoto(showTour-1,night)} close={()=>tour(0)}/>}</>
}
