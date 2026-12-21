"use client"
import {useEffect,useRef,useState} from "react"
import {Pause,Play} from "lucide-react"
import {drawDoor,knob} from "./christmas-door"
import {makeSnow} from "./christmas-snow"
import "./christmas.css"

// Midnatt i Stockholm. Ingen ändring av originalbilderna eller vinterpriserna.
const end=Date.parse("2027-01-02T00:00:00+01:00")
const smooth=(a:number,b:number,x:number)=>{
 const n=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return n*n*(3-2*n)
}
const blend=(a:number,b:number,q:number)=>a+(b-a)*q

// De tre bildarken innehåller 3D-renderade poser i 24 bilder/s.
// Återanvänd samma gångcykel och vinkning utan att ladda fler bilder.
function pose(f:number){
 if(f<54)return f%18
 if(f<148)return f-36
 if(f<196)return 88+(f-124)%24
 return f-84
}

function shadow(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){
 c.save()
 c.translate(x,y)
 c.scale(w,h)
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,color)
 g.addColorStop(1,"transparent")
 c.fillStyle=g
 c.fillRect(-1,-1,2,2)
 c.restore()
}

function drawVisit(c:CanvasRenderingContext2D,photo:HTMLImageElement,plates:HTMLImageElement[],f:number,night:boolean){
 // Håll alla lägen i originalfotots koordinater, även när bilden beskärs.
 const q=(a:number,b:number)=>smooth(a,b,f)
 const open=q(76,108)*(1-q(251,285))
 if(f>=256){drawDoor(c,photo,open,night);return}
 // Steg över trädäcket, handen på handtaget, vändning och passage inåt.
 const walk=Math.min(f,54)/54
 const pull=knob(open)[0]+25+4*q(74,77)+10*q(81,88)
 const deck=blend(517,895,walk)
 const x=blend(blend(deck,pull,q(63,73)),842,q(87,101))-6*q(200,218)+12*q(225,243)+93*q(238,257)
 const y=blend(847,749,walk)-4*q(54,70)+11*q(82,103)-19*q(204,218)-44*q(218,229)-26*q(229,254)
 const height=335-15*walk-39*q(214,246)
 const id=pose(f)
 const plate=plates[Math.floor(id/60)]
 const sx=id%10*208,sy=Math.floor(id%60/10)*260
 function elf(){
  c.save()
  c.globalAlpha=q(0,15)
  if(f>221){
   c.beginPath()
   // Höger karm döljer nissen när han svänger in i förrummet.
   c.rect(785,321,104,blend(430,371,q(221,230)))
   c.clip()
  }
  shadow(c,x-4,y+2,83,14,"#120900ad")
  shadow(c,x,y,49,6,"#0e0300c2")
  if(f<222){
   shadow(c,x-25,y+9,93,26,night?"#13090772":"#21181764")
   if(night)shadow(c,x-8,y+18,57,36,"#9d281e53")
  }
  c.drawImage(plate,sx,sy,208,260,x-height*.4,y-height*.925,height*.8,height)
  c.restore()
 }
 if(f>=222)drawDoor(c,photo,open,night,elf)
 else{drawDoor(c,photo,open,night);elf()}
}

function startScene(canvas:HTMLCanvasElement,greeting:HTMLDivElement){
 const hero=canvas.closest(".hero")!
 const dusk=hero.querySelector<HTMLImageElement>(".pic0 .light-pair img:first-child")!
 const day=hero.querySelector<HTMLImageElement>(".pic0 .daylight")!
 const context=canvas.getContext("2d")
 if(!context||!dusk||!day)return
 const c=context
 const snow=makeSnow()
 let running=false,paused=false,inView=false,ready=false,finished=false
 let width=0,height=0,ratio=1,left=0,top=0,scale=1
 let last=0,time=0,scene=0,raf=0
 const plates=[0,1,2].map(n=>{
  const img=new Image()
  img.decoding="async"
  img.fetchPriority="low"
  img.src="/jul/nisse-"+n+".webp"
  return img
 })
 Promise.all(plates.map(p=>p.decode())).then(()=>{ready=true}).catch(()=>{/* Snön fungerar även om en bild saknas. */})
 function paint(){
  const photo=day.dataset.visible==="true"?day:dusk
  const night=photo===dusk
  c.setTransform(ratio,0,0,ratio,0,0)
  c.clearRect(0,0,width,height)
  if(ready&&!finished&&photo.naturalWidth){
   const f=Math.floor(scene*24)
   if(f<285){
    c.save()
    c.translate(left,top)
    c.scale(scale,scale)
    drawVisit(c,photo,plates,f,night)
    c.restore()
   }else{
    finished=true
    plates.length=0
   }
   const show=f>=109&&f<202
   if(show===greeting.hidden)greeting.hidden=!show
  }
  snow(c,width,height,time,night)
 }
 function resize(){
  const box=dusk.getBoundingClientRect()
  width=box.width
  height=box.height
  if(!width||!height)return
  ratio=Math.min(devicePixelRatio,2,Math.sqrt(2300000/(width*height)))
  canvas.width=Math.round(width*ratio)
  canvas.height=Math.round(height*ratio)
  canvas.style.height=height+"px"
  const focus=parseFloat(getComputedStyle(dusk).objectPosition)/100
  scale=Math.max(width/1672,height/941)
  left=(width-1672*scale)*focus
  top=(height-941*scale)/2
  greeting.style.setProperty("--greeting-x",left+916*scale+"px")
  greeting.style.top=top+495*scale+"px"
  paint()
 }
 function tick(now:number){
  if(!running)return
  raf=requestAnimationFrame(tick)
  if(last&&now-last<1000/30-1)return
  const elapsed=last?Math.min(.1,(now-last)/1000):0
  last=now
  time+=elapsed
  if(ready&&!finished&&(day.dataset.visible==="true"?day:dusk).naturalWidth)scene+=elapsed
  paint()
 }
 function sync(){
  const play=inView&&!document.hidden&&!paused&&!document.body.matches(".nav-open,.modal-open")
  if(running===play)return
  running=play
  last=0
  if(play)raf=requestAnimationFrame(tick)
  else cancelAnimationFrame(raf)
 }
 const view=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync()})
 const size=new ResizeObserver(resize)
 const dialogs=new MutationObserver(sync)
 const lighting=new MutationObserver(()=>{if(!running)paint()})
 lighting.observe(day,{attributes:true,attributeFilter:["data-visible"]})
 view.observe(canvas)
 size.observe(dusk)
 dialogs.observe(document.body,{attributes:true,attributeFilter:["class"]})
 document.addEventListener("visibilitychange",sync)
 return {
  pause(value:boolean){paused=value;sync()},
  stop(){
   running=false
   cancelAnimationFrame(raf)
   view.disconnect()
   size.disconnect()
   lighting.disconnect()
   dialogs.disconnect()
   document.removeEventListener("visibilitychange",sync)
   canvas.width=canvas.height=0
  }
 }
}

export function useChristmas(first:boolean){
 const [season,setSeason]=useState(false)
 const [playing,setPlaying]=useState(false)
 const [started,setStarted]=useState(false)
 const canvas=useRef<HTMLCanvasElement>(null)
 const bubble=useRef<HTMLDivElement>(null)
 const scene=useRef<ReturnType<typeof startScene>>(undefined)
 useEffect(()=>{
  if(Date.now()>=end)return
  setSeason(true)
  const motion=matchMedia("(prefers-reduced-motion: reduce)")
  function preference(){
   setPlaying(!motion.matches)
   setStarted(!motion.matches)
  }
  preference()
  motion.addEventListener("change",preference)
  let timer:number
  function check(){
   clearTimeout(timer)
   const left=end-Date.now()
   if(left<=0)setSeason(false)
   else timer=window.setTimeout(check,Math.min(left,86400000))
  }
  check()
  window.addEventListener("pageshow",check)
  document.addEventListener("visibilitychange",check)
  return ()=>{
   clearTimeout(timer)
   motion.removeEventListener("change",preference)
   window.removeEventListener("pageshow",check)
   document.removeEventListener("visibilitychange",check)
  }
 },[])
 const visible=first&&season&&started
 useEffect(()=>{
  if(!visible)return
  const run=startScene(canvas.current!,bubble.current!)
  scene.current=run
  return ()=>{run?.stop();scene.current=undefined}
 },[visible])
 useEffect(()=>{scene.current?.pause(!playing)},[playing,visible])
 const label=playing?"Pausa julscenen":"Spela julscenen"
 return {
  crop:season&&started,
  overlay:visible&&<div className="julscen">
   <canvas ref={canvas} aria-hidden="true"/>
   <div ref={bubble} className="julhalsning" hidden><span>God Jul &amp; Gott nytt År</span> alla bastuälskare.</div>
  </div>,
  control:first&&season&&<button type="button" className="round julknapp" aria-label={label} title={label} onClick={()=>{setStarted(true);setPlaying(!playing)}}>
   {playing?<Pause/>:<Play/>}
  </button>
 }
}
