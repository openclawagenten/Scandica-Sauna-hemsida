"use client"
import {useEffect,useRef,useState,type CSSProperties} from "react"
import {Snowflake,Sun,ChevronsLeftRight,Plus,Layers,TreePine,PanelTop} from "lucide-react"
import {picture} from "@/lib/saunas"

const facts=[
 {title:"Stenull i väggar och tak",measure:"100 mm",icon:Layers,x:68,y:26,
  copy:"Varm luft stiger. Därför har taket samma tjocka lager stenull som väggarna. Isoleringen bromsar värmeförlusten och hjälper bastun att hålla värmen även när det är minusgrader ute."},
 {title:"Härdat glas",measure:"8 mm",icon:PanelTop,x:72,y:51,
  copy:"Både fönster och dörr har 8 mm tjockt härdat glas. Härdningen gör att glaset tål större temperaturskillnader än vanligt glas, till exempel när du öppnar dörren en kall vinterkväll."},
 {title:"Skandinavisk gran",measure:"95 × 45 mm",icon:TreePine,x:56,y:58,
  copy:"Stommen byggs av granreglar på 95 × 45 mm. På insidan sitter 19 mm granpanel och under fötterna har du 28 mm tjocka golvbrädor. Trä leder värme långsamt och känns därför behagligt mot huden."}
]

export function Climate(){
 const scene=useRef<HTMLDivElement>(null)
 const [selected,select]=useState(0),[split,change]=useState(45),[touched,touch]=useState(false)
 useEffect(()=>{
  if(!scene.current||touched||window.matchMedia("(prefers-reduced-motion: reduce)").matches||!window.IntersectionObserver)return
  let frame=0
  const observer=new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting)return
   observer.disconnect()
   const start=performance.now()
   function draw(now:number){
    const t=Math.min(1,(now-start)/2250)
    change(Math.round(45+43*Math.sin(Math.PI*t)**2))
    if(t<1)frame=requestAnimationFrame(draw)
   }
   frame=requestAnimationFrame(draw)
  },{threshold:.35})
  observer.observe(scene.current)
  return ()=>{observer.disconnect();cancelAnimationFrame(frame)}
 },[touched])
 function slide(value:number){touch(true);change(value)}
 function drag(e:React.PointerEvent<HTMLInputElement>){
  if(e.type==="pointerdown"){
   e.currentTarget.setPointerCapture(e.pointerId)
   e.currentTarget.focus({preventScroll:true})
  }
  if(!e.currentTarget.hasPointerCapture(e.pointerId))return
  const {left,width}=e.currentTarget.getBoundingClientRect()
  slide(Math.round(Math.min(1,Math.max(0,(e.clientX-left)/width))*100))
 }
 const fact=facts[selected]
 return <section id="material" className="climate section" aria-labelledby="climate-title">
  <div className="limit climate-layout">
   <div className="climate-lead"><p className="kicker">Material och isolering</p>
    <h2 id="climate-title">Byggd för <em>skandinaviska vintrar.</em></h2>
    <p>Alla tre modeller har en stomme av skandinavisk gran, 100 mm stenull i väggar och tak samt 8 mm härdat glas i fönster och dörr. I Sauna 1 fungerar förrummet som en sluss. Det släpper in mindre kall luft när du går ut och in.</p>
   </div>
   <div className="climate-photo">
    <div className="season" ref={scene} style={{"--split":split+"%"} as CSSProperties}>
     <img src={picture("ett-plat-kvall")} loading="lazy" alt="Bastun vid sjön en sommarkväll"/>
     <img className="winter" src={picture("ett-vinter")} loading="lazy" alt="Samma bastu i vinterlandskap"/>
     {fact&&<i key={selected} className="measure-pin" style={{left:fact.x+"%",top:fact.y+"%"}} aria-hidden="true"><span>{fact.measure}</span></i>}
     <div className="season-line" aria-hidden="true"><span><ChevronsLeftRight size={24}/></span></div>
     <input type="range" min="0" max="100" step="1" value={split} aria-label="Jämför vinter och sommar" aria-valuetext={split+" procent vinter, "+(100-split)+" procent sommar"} onPointerDown={drag} onPointerMove={drag} onChange={e=>slide(Number(e.target.value))}/>
    </div>
    <div className="season-legend"><button onClick={()=>slide(100)}><Snowflake size={18}/>Vinter</button><span>Dra för att byta årstid</span><button onClick={()=>slide(0)}>Sommar<Sun size={18}/></button></div>
   </div>
   <div className="materials">{facts.map(({title,measure,icon:Icon,copy},i)=><div className={"material"+(selected===i?" active":"")} key={title}>
    <button aria-expanded={selected===i} aria-controls={"fact-"+i} onClick={()=>select(i===selected?-1:i)}>
      <Icon aria-hidden="true" size={22}/><span>{title}</span><b>{measure}</b><Plus aria-hidden="true" size={18}/>
    </button>
    <div className="material-answer" id={"fact-"+i} aria-hidden={selected!==i}><div><p>{copy}</p></div></div>
   </div>)}</div>
  </div>
 </section>
}
