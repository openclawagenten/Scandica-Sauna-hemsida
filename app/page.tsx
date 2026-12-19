"use client"
import {useState} from "react"
import {Play,Plus,Columns2,Maximize2,ChevronDown,MapPin} from "lucide-react"
import {models,modelName,cover,picture,money,size,questions,productUrl,winterDiscount} from "@/lib/saunas"
import {Header,Footer,Switcher,Colours,Controls,Modal,Info,useSwipe} from "./common"

import {LightSwitch,LightPair,useNight} from "./lighting"
import {Tour} from "./tour"
import {Climate} from "./climate"
import {Reviews} from "./reviews"
import {Visit} from "./visit"
import {WinterOffer,WinterPrice,saving} from "./winter"
import {HomeRequest} from "./inquiry"

const slides=["Bastu med förrum vid en insjö","Bastu med panoramafönster och sidoentré vid vattnet","Kompakt bastu med falsad plåt i en trädgård"]

function heroPhoto(index:number,night:boolean){
 return picture(models[index].id===1&&night?"ett-plat":cover(models[index],true,false,false,night))
}

function Hero({tour,active,select}:{tour:(id:number)=>void,active:number,select:React.Dispatch<React.SetStateAction<number>>}){
 const move=(d:number)=>select(n=>(n+d+slides.length)%slides.length)
 const swipe=useSwipe(move)
 const model=models[active],night=useNight()
 return <section className="hero" aria-label="Utomhusbastur" {...swipe}>
 <div className="hero-camera">{slides.map((slide,i)=>
  <div className={`hero-pic pic${i} ${active===i?"visible":""}`} key={i} aria-hidden={i!==active}>
   <LightPair dusk={heroPhoto(i,true)} day={heroPhoto(i,false)} first={i===0} priority={active===i}
    alt={slide+(night?" i skymning":" i dagsljus")}/>
  </div>
 )}</div>
 <div className="shade"/>
 <div className="hero-layer limit">
 <div className="hero-copy">
 <p className="kicker">Skandinaviska utomhusbastur</p>
 <h1>Din egen bastu.<br/><em>Året om.</em></h1>
 <p className="lead">Tre isolerade modeller i skandinavisk gran.<br className="wide-break"/> Välj mellan el och ved, träpanel och falsad plåt.</p>
 <div className="hero-actions"><a className="pill light" href="#modeller">Se våra modeller</a>
 <button className="play" onClick={()=>tour(model.id)}><span><Play size={16} fill="currentColor" strokeWidth={1}/></span>Kliv in i bastun</button></div>
 </div>
 <div className="hero-bottom">
 <div className="slide-controls"><Controls step={move} label="modell"/><div className="progress" aria-hidden="true">0{active+1}<i><b style={{width:((active+1)*100/3)+'%'}}/></i><span>03</span></div><LightSwitch/></div>
 <a className="slide-link" aria-live="polite" href={productUrl(model.id,true)}><span>Scandica Sauna {model.id}<small>{model.area} m² &nbsp;·&nbsp; {model.heading}</small></span><i className="round"><Plus/></i></a>
 </div>
 </div></section>
}
function Collection({metal,setMetal,brown,setBrown}:{metal:boolean,setMetal:(value:boolean)=>void,brown:boolean,setBrown:(value:boolean)=>void}){
 const [compare,show]=useState(false),night=useNight()
 return <section className="collection section limit" id="modeller">
 <div className="section-head"><div className="collection-intro"><div><p className="kicker">Vintererbjudande · {winterDiscount} % rabatt</p><h2>Våra bastur</h2></div><LightSwitch/></div>
 <div><Switcher metal={metal} setMetal={setMetal}/><Colours metal={metal} brown={brown} onChange={setBrown}/></div></div>
 <div className="products" aria-live="polite">{models.map(m=><a key={m.id} href={productUrl(m.id,metal,false,brown)} className={"model-card card"+m.id}>
 <div className={"model-photo"+(metal&&m.id===1?" panorama":"")}>
  <LightPair dusk={metal&&!brown?heroPhoto(m.id-1,true):picture(cover(m,metal,false,brown,true))}
   day={picture(cover(m,metal,false,brown,false))}
   alt={m.heading+(night?" i kvällsljus, ":" i dagsljus, ")+(brown?"brunt":"svart")+(metal?" trä på fronten och falsad plåt":" trä runt om")}/>
  <span className="saved-badge">Spara {money(saving({m,metal}))}</span>
 </div>
 <div className="card-title"><h3>{modelName(m.id)}</h3><span>{m.area} m²</span></div>
 <p>{m.short}</p>
 <div className="model-bottom"><WinterPrice m={m} metal={metal}/><span className="model-link">Visa modell</span></div>
 </a>)}</div>
 <div className="under-cards">
  <p>Priserna inkluderar moms och elaggregat. Överstruket pris är det lägsta priset under de 30 dagarna före kampanjen. Frakt och tillval tillkommer.</p>
  <div className="model-actions"><button className="under-link" onClick={()=>show(true)}><Columns2 size={18}/>Jämför modellerna</button>
   <a className="under-link" href="#visning"><MapPin size={18}/>Se bastun i Ullared</a></div>
 </div>
 {compare&&<Modal close={()=>show(false)} label="Jämför modellerna" style="comparison"><p className="kicker">Scandica Sauna</p><h2>Jämför modellerna</h2>
 <div className="compare-grid">{models.map(m=><div key={m.id}><a href={productUrl(m.id,metal,false,brown)}><img alt={m.heading} src={picture(cover(m,metal,false,brown,night))} style={{objectPosition:metal&&m.id===1?"94%":"center"}}/><h3>Sauna {m.id}</h3></a></div>)}</div>
 {[["Bredd × djup",...models.map(size)],["Höjd","2,50 m","2,50 m","2,50 m"],["Entré","Förrum","Sida","Front"],["Glas","Panorama","Panorama","Delad front"],["El, 9 kW","Ingår","Ingår","Ingår"],["Ved","Tillval","Tillval","Tillval"]].map(([label,...row])=><div key={label} className="compare-row"><b>{label}</b><div className="compare-grid">{row.map((v,i)=><span key={i}>{v}</span>)}</div></div>)}
 {[false,true].map(pl=> <div className="compare-row" key={String(pl)}><b>{pl?"Falsad plåt":"Träpanel"}, från</b>
  <div className="compare-grid">{models.map(m=><WinterPrice compact key={m.id} m={m} metal={pl}/>)}</div>
 </div>)}
 <p className="hint">Inkl. moms. Överstruket pris är lägsta priset under de 30 dagarna före kampanjen.</p>
 <div className="compare-grid choose">{models.map(m=><a key={m.id} href={productUrl(m.id,metal,false,brown)}>Välj {m.id}</a>)}</div>
 </Modal>}
 </section>
}
const guide=(night:boolean)=>[
 {title:"Vilken storlek passar?",text:"Vill du kunna byta om under tak? Välj Sauna 1 med förrum. För fri utsikt på mindre yta har Sauna 2 en hel glasfront. Har du bara två meter på bredden ryms Sauna 3.",image:cover(models[0],false,false,false,night)},
 {title:"Träpanel eller falsad plåt?",text:"Granpanel runt om ger en sammanhållen träfasad. Väljer du plåt får sidorna och baksidan stående falsar, medan fronten behåller träets struktur. Välj mellan svart och brunt trä i båda utförandena.",image:cover(models[2],false,false,false,night)},
 {title:"El eller ved?",text:"Elaggregatet på 9 kW med Wi-Fi ingår. Vill du tända en brasa finns vedkamin med skorstenspaket som tillval till alla tre modellerna. Priset för vedeldning anges i offerten.",image:"insida-1-ved"},
 {title:"Inför leverans",text:"Mät vägen fram till platsen. Berätta om smala passager, träd och höjdskillnader när du skickar din förfrågan. Vi går igenom underlag, transport och lyft med dig och tar med kostnaderna i offerten.",image:cover(models[1],true,false,false,night)}
]
function Guide({tour}:{tour:()=>void}){
 const [item,setItem]=useState(0),selected=Math.max(0,item),entries=guide(true),current=entries[selected]
 return <>
 <section className="immerse" aria-label="Inuti bastun">
 <picture><source media="(max-width: 700px)" srcSet={picture("portrait-1")}/><img loading="lazy" width="1672" height="941" alt="Kvällsljus över sjön genom bastuns panoramafönster" src={picture("insida-1")}/></picture>
 <div><p className="kicker">Scandica Sauna 1</p><h2>Utsikten från <em>laven.</em></h2>
 <button onClick={tour} className="pill light"><Maximize2 size={17}/>Utforska insidan</button></div></section>
 <section className="guide limit section" id="guide"><div className="guide-image">{current.image.startsWith("insida-")?
 <img loading="lazy" src={picture(current.image)} alt={current.title}/>:
 <LightPair dusk={picture(current.image)} day={picture(guide(false)[selected].image)} alt={current.title}/>}</div>
 <div className="guide-text"><p className="kicker">Bastuguiden</p><h2>Hitta rätt bastu.</h2>{entries.map((g,i)=><div key={i} className="guide-option"><button aria-expanded={item===i} onClick={()=>setItem(item===i?-1:i)}>{g.title}<ChevronDown size={20}/></button>{item===i&&<p>{g.text}</p>}</div>)}
 <a className="pill dark" href="#modeller">Välj modell</a></div></section>
 <section className="faq section" id="fragor"><div className="limit"><div><p className="kicker">Inför köpet</p><h2>Vanliga frågor</h2></div>
 <div>{questions.map(([q,a])=><Info title={q} key={q}><p>{a}</p></Info>)}</div></div></section>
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
 <WinterOffer/>
 {ask&&<HomeRequest initial={{m:models[active],metal,brown}} close={()=>show(false)}/>}
 {showTour>0&&<Tour start={showTour} openingPhoto={heroPhoto(showTour-1,night)} close={()=>tour(0)}/>}</>
}
