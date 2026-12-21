"use client"
import {useEffect,useRef,useState} from 'react'
import {Maximize2,ChevronRight} from 'lucide-react'
import {LightSwitch,Scene,useNight} from "@/app/lighting"
import {Header, Footer, Controls, Info, Modal, Switcher, Colours, Heating, SelectionPrice, ModelPrice, useSwipe} from '@/app/common'
import {origin, brand, organizationId} from "@/lib/public-site"
import {cover,cost,facade,gallery,modelName,money,picture,productUrl,size,specs,stove,type Model,type Shot,models,metalSupplement} from '@/lib/saunas'
import {Accessories} from "@/app/accessories"
import {Tour} from "@/app/tour"
import {configuration,extrasTotal,type Counts} from "@/lib/options"
import {guides} from "@/app/guides"
import {VisitActions} from "@/app/visit"
import {VisitPopup} from "@/app/visit-popup"
import {Request} from "@/app/inquiry"
function Photo({shot,name,mode=""}:{shot:Shot,name:string,mode?:string}){
 const Image=mode==="thumb"||shot.contain?"img":Scene
 return <Image loading={mode==="thumb"?"lazy":"eager"} fetchPriority={mode==="thumb"?"low":"high"} className={mode} src={picture(shot.file)} alt={name+" – "+shot.caption} style={{objectPosition:shot.position??"50% 50%",transformOrigin:shot.detail,transform:shot.detail?"scale(2.35)":"none",objectFit:shot.contain||(!shot.detail&&mode==="full")?"contain":"cover"}}/>
}
function Gallery({shots,name,onTour}:{shots:Shot[],name:string,onTour:()=>void}){
 const [active,set]=useState(0),[enlarge,open]=useState(false)
 const step=(d:number)=>set(n=>(n+d+shots.length)%shots.length),swipe=useSwipe(step)
 useEffect(()=>{
  if(!enlarge)return
  function key(e:KeyboardEvent){if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1)}
  window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key)
 },[enlarge,shots.length])
 const thumbs=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const strip=thumbs.current,button=strip?.children[active] as HTMLElement|undefined
  if(strip&&button){
   const diff=button.getBoundingClientRect().left-strip.getBoundingClientRect().left
   if(diff<0||diff+button.offsetWidth>strip.clientWidth)strip.scrollLeft+=diff-(strip.clientWidth-button.offsetWidth)/2
  }
 },[active])
 const shot=shots[active]??shots[0]
 const light=shot.file===shots[0].file
 const caption=(shot.actual?"":"Visualisering · ")+shot.caption
 return <div className="gallery" aria-label={name}>
 <div className="big-pic" {...swipe}>{light&&<LightSwitch/>}<button aria-label="Förstora bild" onClick={()=>open(true)}><Photo name={name} shot={shot} key={active}/><i className="round"><Maximize2 size={17}/></i></button>
 <Controls step={step}/><span className="number">{active+1} / {shots.length}</span></div>
 <div className="thumbnails" ref={thumbs}>{shots.map((s,i)=><button key={i} onClick={()=>set(i)} aria-pressed={i===active} aria-label={"Visa bild "+(i+1)+", "+s.caption}><Photo name={name} shot={s} mode="thumb"/></button>)}</div>
 <div className="gallery-info"><p className="pic-label" aria-live="polite">{caption}</p><button className="text-link" onClick={onTour}>Kliv in i bastun</button></div><p className="pic-label">Galleriet visar även andra utföranden och tillval.</p>
 {enlarge&&<Modal label="Bildgalleri" close={()=>open(false)} style="lightbox"><div className="full-frame" {...swipe}><Photo name={name} shot={shot} key={active} mode="full"/>{light&&<LightSwitch/>}</div><div className="viewer-bar"><span>{active+1} / {shots.length} &nbsp; {caption}</span><Controls step={step}/></div></Modal>}
 </div>
}
// Samma variant och pris i serverns HTML och efter ett byte av fasad eller aggregat.
// Lösa tillbehör hör till offerten och ingår inte i själva modellpriset.
function ProductData({m,metal,fire,brown}:{m:Model,metal:boolean,fire:boolean,brown:boolean}){
 const url=origin+productUrl(m.id,metal,fire,brown)
 const images=gallery(m,metal,fire,brown).map(shot=>origin+picture(shot.file))
 const product={
  "@type":"Product","@id":origin+productUrl(m.id)+"#product",url,
  name:modelName(m.id),description:m.text,image:[...new Set(images)],category:"Utomhusbastu",
  brand:{"@type":"Brand",name:brand},
  additionalProperty:specs(m,metal,fire,brown).map(([name,value])=>({"@type":"PropertyValue",name,value})),
  offers:{"@type":"Offer",url,price:cost(m,metal,fire),priceCurrency:"SEK",
    seller:{"@id":organizationId},itemCondition:"https://schema.org/NewCondition"}
 }
 const json=JSON.stringify({"@context":"https://schema.org","@graph":[product]}).replaceAll("<","\\u003c")
 return <script type="application/ld+json" dangerouslySetInnerHTML={{__html:json}}/>
}

export default function Product({m,startMetal,startFire,startBrown}:{m:Model,startMetal:boolean,startFire:boolean,startBrown:boolean}){
 const [metal,change]=useState(startMetal),[fire,heat]=useState(startFire),[ask,show]=useState(false)
 const [brown,tint]=useState(startBrown),[counts,update]=useState<Counts>({}),[tour,openTour]=useState(false)
 const night=useNight()
 const extras=extrasTotal(configuration(brown,counts))
 const selection={m,metal,fire,extras}
 const name=modelName(m.id),shots=gallery(m,metal,fire,brown,night)
 const select=(a:boolean,b:boolean,c=brown)=>{change(a);heat(b);tint(c);window.history.replaceState(window.history.state,"",productUrl(m.id,a,b,c))}
 return <><Header/><main id="innehall" className="product-main limit">
 <nav className="crumbs" aria-label="Brödsmulor"><a href="/">Hem</a><ChevronRight/><a href="/#modeller">Våra bastumodeller</a><ChevronRight/><span>{name}</span></nav>
 <div className="product-grid">
 <Gallery shots={shots} key={[m.id,metal,fire,brown].join("-")} name={name} onTour={()=>openTour(true)}/>
 <div className="config">
 <p className="kicker">{m.heading} &nbsp;·&nbsp; {m.area} m²</p><h1>{name}</h1>
 <p className="intro wide-intro">{m.text}</p>
 <div className="p-price" aria-live="polite"><SelectionPrice {...selection}/></div>
 <div className="opt-title">Fasad<span>{metal?"+ "+money(metalSupplement):"Standard"}</span></div>
 <Switcher metal={metal} setMetal={a=>select(a,fire)}/>
 <Colours metal={metal} brown={brown} onChange={v=>select(metal,fire,v)}/>
 <p className="hint">{facade(metal,brown)}</p>
 <Heating fire={fire} onChange={f=>select(metal,f)}/>
 <p className="hint">{stove(m,fire)}</p>
 <Accessories counts={counts} update={update}/>
 <div className="sum-selection" aria-live="polite"><SelectionPrice {...selection}/></div>
 <p className="hint">{extras>0?"Varav valda tillbehör "+money(extras)+". ":""}Frakt tillkommer i offerten.</p>
 <button className="pill dark full-button" onClick={()=>show(true)}>Begär offert</button>
 <p className="hint centered">Du får totalpris med frakt och leveranstid. Offerten är kostnadsfri och inte bindande för dig.</p>
 <VisitActions/>
 <p className="intro small-intro">{m.text}</p><div className="info-pack"><Info title="Mått och specifikationer"><dl>{specs(m,metal,fire,brown).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></Info>
 <Info title="Det här ingår"><p>Isolerad bastu med {metal?"falsad plåt på sidor och baksida":"träpanel"}, härdat glas, två raka lavar med sittytor i al{m.id!==3?", två hörnlampor":""}, termometer, hygrometer och timglas. {!fire?"Harvia Cilindro 9 kW med Wi-Fi ingår. Bastustenar är tillval.":stove(m,fire)}</p><a href={guides.heat.path} className="text-link">{guides.heat.link}</a></Info>
 <Info title={m.id===1?"Förrummets placering":"Placering av bastun"}><p>{m.extra}</p>{m.id===3?
   <a href={guides.cube.path} className="text-link">{guides.cube.link}</a>:
   <a href={guides.foyer.path} className="text-link">{guides.foyer.link}</a>}</Info>
 <Info title="Leverans och installation"><p>Vi beräknar frakten utifrån ditt postnummer. Berätta hur långt det är från närmaste körbara väg till platsen. Markarbete, lyft och installation ligger utanför grundpriset. Vi bekräftar vad som ingår i leveransen före beställning.</p>
 <p><a className="text-link" href={guides.delivery.path}>{guides.delivery.link}</a></p>
 <a className="text-link" href="/kopvillkor">Läs köpvillkoren</a></Info></div>
 </div>
 </div>
 <div className="others"><h2>Fler modeller</h2><div>{models.filter(other=>other.id!==m.id).map(other=><a href={productUrl(other.id,metal,fire,brown)} key={other.id}><img loading="lazy" src={picture(cover(other,metal,fire,brown,night))} style={{objectPosition:metal&&other.id===1?"94%":"center"}} alt={modelName(other.id)+" – "+other.short}/><div><strong>{modelName(other.id)}</strong><p>{size(other)} · {other.heading}</p><p>{fire?"Vedeldad":"Elaggregat"}</p><ModelPrice m={other} metal={metal} fire={fire}/></div></a>)}</div></div>
 {tour&&<Tour start={m.id} startFire={fire} metal={metal} brown={brown} close={()=>openTour(false)} onSelect={(id,f)=>{if(id===m.id){select(metal,f);openTour(false)}else{window.location.assign(productUrl(id,metal,f,brown))}}}/>}
 {ask&&<Request m={m} brown={brown} counts={counts} metal={metal} fire={fire} close={()=>show(false)}/>}
 <ProductData m={m} metal={metal} fire={fire} brown={brown}/>
 </main><Footer/><VisitPopup product={m} onRequest={()=>show(true)}/></>
}
