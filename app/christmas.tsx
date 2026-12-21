"use client"
import {useEffect,useRef,useState} from "react"
import {Pause,Play} from "lucide-react"
import {drawBench} from "./christmas-bench"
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

// Poserna är 3D-renderade i 24 bilder/s. Samma tolv steg och 24
// vinkningsbilder upprepas för att slippa ladda dubbletter.
function pose(f:number){
 if(f<66)return f
 if(f<138)return 54+(f-54)%12
 if(f<206)return f-72
 if(f<254)return 110+(f-206)%24
 return f-120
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

// Höjd längs en kastparabel mellan avstamp och landning.
function jump(start:number,end:number,height:number,f:number){
 const t=(f-start)/(end-start)
 return Math.max(0,4*t*(1-t)*height)
}

function drawVisit(c:CanvasRenderingContext2D,photo:HTMLImageElement,plates:HTMLImageElement[],f:number,night:boolean){
 // Fotot och dörrens gångjärn har samma koordinater i båda ljuslägena.
 const q=(a:number,b:number)=>smooth(a,b,f)
 const open=q(154,178)*(1-q(287,315))
 const stamp=(frame:number,x:number,feet:number,size:number)=>{
  const id=pose(frame)
  c.drawImage(plates[Math.floor(id/60)],id%10*168,Math.floor(id%60/10)*224,168,224,
    x-.375*size,feet-.936*size,.75*size,size)
 }

 drawBench(c,photo,night,()=>{
  if(f<298)return
  // Skorna och den avtagna rocken blir kvar på golvet.
  if(f>=326){
   shadow(c,1005,683,44*q(326,340)+1,8,"#461804a1")
   shadow(c,1063,682,36,6,"#291006ad")
  }
  if(f>=345)stamp(409,1063,680,233)
  const x=blend(947,1063,q(296,320))+51*q(344,356)+23*q(368,389)
  const seat=q(369,389)
  const lift=jump(344,356,38,f)+jump(369,389,80,f)
  const feet=680-69*seat-lift+3*q(387,389)*(1-q(389,394))
  c.save()
  c.globalAlpha=1-seat
  shadow(c,x-1,682,45,9,"#41190299")
  c.restore()
  if(seat>0)shadow(c,1136,583,45,10,"rgba(66,33,12,"+seat*.61+")")
  stamp(f,x,feet,233-5*seat)
 })
 if(f>=315)return

 const walk=Math.max(0,Math.min(1,(f-54)/84))
 const peek=1493+51*q(0,12)-11*q(16,21)+66*q(22,35)
 const deck=blend(1599,1462,q(36,54))-550*walk
 const atDoor=knob(open)[0]+40
 const reach=blend(deck,atDoor,q(139,150))
 const x=blend(blend(peek,reach,q(32,38)),842,q(160,170))-6*q(258,272)+111*q(281,302)
 const y=692+108*q(29,55)-38*walk-4*q(140,145)+7*q(165,171)-32*q(264,274)-48*q(273,283)-7*q(283,297)
 const size=222+61*q(28,56)-3*walk-47*q(264,290)
 const lift=jump(145,165,101,f)
 function outside(){
  c.save()
  if(f<35){
   // Först syns bara luvspetsen och sedan näsan runt det bortre hörnet.
   c.beginPath()
   c.moveTo(1556,409)
   c.lineTo(1551,718)
   c.lineTo(1672,718)
   c.lineTo(1672,409)
   c.closePath()
   c.clip()
  }
  if(f>=275){
   // Låt dörrkarmen skymma nissen när han går in bakom väggen.
   c.beginPath()
   c.rect(785,321,104,blend(430,371,q(275,282)))
   c.clip()
  }
  shadow(c,x-4,y+2,61,11,"#120900ad")
  if(lift<30)shadow(c,x,y,36,5,"#0e0300b2")
  if(f<275){
   shadow(c,x-23,y+8,78,21,night?"#13090772":"#21181764")
   if(night)shadow(c,x-6,y+14,38,25,"#9d281e53")
  }
  stamp(f,x,y-lift,size)
  c.restore()
 }
 if(f>=275)drawDoor(c,photo,open,night,f<303?outside:undefined)
 else{drawDoor(c,photo,open,night);outside()}
}

function startScene(canvas:HTMLCanvasElement,greeting:HTMLDivElement){
 const hero=canvas.closest(".hero")!
 const dusk=hero.querySelector<HTMLImageElement>(".pic0 .light-pair img:first-child")!
 const day=hero.querySelector<HTMLImageElement>(".pic0 .daylight")!
 const context=canvas.getContext("2d")
 if(!context||!dusk||!day)return
 const c=context
 const picture=hero.querySelector<HTMLElement>(".pic0")!
 const snow=makeSnow()
 let running=false,paused=false,inView=false,ready=false,stopped=false
 let width=0,height=0,ratio=1,left=0,top=0,scale=1,doorFocus=0,seatFocus=0
 let last=0,time=0,scene=0,raf=0,previous=-1
 // Börja så snart första bildarket är avkodat. Vid långsam anslutning
 // väntar nissen hellre på nästa ark än att försvinna mitt i ett steg.
 const plates:HTMLImageElement[]=[]
 const lastFrame=[59,191,299,344,Infinity]
 let through=-1
 async function loadPlates(){
  for(let i=0;i<lastFrame.length&&!stopped;i++){
   const img=new Image()
   img.decoding="async"
   img.fetchPriority=i===0?"auto":"low"
   img.src="/jul/tomte-"+i+".webp"
   await img.decode()
   plates.push(img)
   through=lastFrame[i]
   ready=true
  }
 }
 loadPlates().catch(()=>{
  if(stopped)return
  ready=false
  greeting.hidden=true
  canvas.removeAttribute("data-visit")
  previous=-1
  pan(408)
 })
 // Låt små skärmar följa gången från husknuten till dörren och sedan till laven.
 function pan(f:number){
  const focus=blend(blend(1,doorFocus,smooth(38,142,f)),seatFocus,smooth(263,330,f))
  left=(width-1672*scale)*focus
  if(focus===previous)return
  previous=focus
  picture.style.setProperty("--tracking",focus*100+"%")
  greeting.style.setProperty("--greeting-x",left+921*scale+"px")
 }
 function markVisit(){
  // Låt besökaren se landningen även när vinterrutan väntar på att visas.
  canvas.toggleAttribute("data-visit",running&&ready&&scene<18.5)
 }
 function paint(){
  const photo=day.dataset.visible==="true"?day:dusk
  const night=photo===dusk
  c.setTransform(ratio,0,0,ratio,0,0)
  c.clearRect(0,0,width,height)
  if(ready&&photo.naturalWidth){
   const f=Math.min(408,Math.floor(scene*24))
   pan(scene*24)
   c.save()
   c.translate(left,top)
   c.scale(scale,scale)
   drawVisit(c,photo,plates,f,night)
   c.restore()
   const show=f>=180&&f<254
   if(show===greeting.hidden)greeting.hidden=!show
   // Släpp varje bildark när dess sista rörelse har spelats.
   if(f>=138)delete plates[0]
   if(f>=254)delete plates[1]
   if(f>=300)delete plates[2]
   if(f>=360)delete plates[3]
   markVisit()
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
  const style=getComputedStyle(picture)
  doorFocus=parseFloat(style.getPropertyValue("--door"))/100
  seatFocus=parseFloat(style.getPropertyValue("--seat"))/100
  scale=Math.max(width/1672,height/941)
  top=(height-941*scale)/2
  previous=-1
  greeting.style.top=top+520*scale+"px"
  paint()
 }
 function tick(now:number){
  if(!running)return
  raf=requestAnimationFrame(tick)
  if(last&&now-last<1000/30-1)return
  const elapsed=last?Math.min(.1,(now-last)/1000):0
  last=now
  time+=elapsed
  if(ready&&scene<19&&(day.dataset.visible==="true"?day:dusk).naturalWidth)scene=Math.min(scene+elapsed,through/24)
  paint()
 }
 function sync(){
  const play=inView&&!document.hidden&&!paused&&!document.body.matches(".nav-open,.modal-open")
  if(running===play)return
  running=play
  markVisit()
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
   stopped=true
   running=false
   cancelAnimationFrame(raf)
   view.disconnect()
   size.disconnect()
   lighting.disconnect()
   dialogs.disconnect()
   document.removeEventListener("visibilitychange",sync)
   picture.style.removeProperty("--tracking")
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
