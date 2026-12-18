"use client"
import {useEffect,useRef} from "react"

// Door bounds in the original product photos, before object-fit cropping.
// Fractions of the photo keep the hinge on the jamb at any screen size.
const doors=[
 {metal:[.463,.340,.070,.395],wood:[.192,.316,.104,.431]},
 {metal:[.56,.267,.076,.516],wood:[.585,.25,.079,.541]},
 {metal:[.68,.28,.092,.454],wood:[.608,.244,.105,.484]}
]
type Props={model:number,metal:boolean,photo:string,ready:()=>void,finish:()=>void}
export function Doorway({model,metal,photo,ready,finish}:Props){
 const view=useRef<HTMLDivElement>(null)
 const facade=useRef<HTMLImageElement>(null)
 useEffect(()=>{
  const stage=view.current!,wall=facade.current!
  const room=stage.closest(".visit")!.querySelector<HTMLImageElement>(".room-image")!
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)")
  if(motion.matches){finish();return}
  let cancelled=false
  const stop=()=>{if(!cancelled)finish()}
  const timeout=window.setTimeout(stop,4100)
  function prepare(){
   if(cancelled)return
   if(!wall.naturalWidth||!room.naturalWidth){stop();return}
   const [x,y,w,h]=model===1&&metal&&["/bilder/ett-plat.webp","/bilder/ett-plat-dag.webp"].includes(photo)?[.469,.340,.065,.398]:doors[model-1][metal?"metal":"wood"]
   const W=stage.clientWidth,H=stage.clientHeight
   const hero=document.querySelector<HTMLImageElement>(".hero-pic.visible img[data-visible=true]")
   const rect=hero?.getBoundingClientRect()
   const fromHero=hero&&rect&&hero.currentSrc===wall.currentSrc&&rect.top<=1&&rect.bottom>H*.45
   // Start at the exact position the visitor saw before opening the tour.
   const [ax,ay]=fromHero?getComputedStyle(hero).objectPosition.split(" ").map(p=>parseFloat(p)/100):[x+w/2,.5]
   const width=fromHero?rect.width:W,height=fromHero?rect.height:H
   const ratio=Math.max(width/wall.naturalWidth,height/wall.naturalHeight)
   const imageW=wall.naturalWidth*ratio,imageH=wall.naturalHeight*ratio
   const startX=(fromHero?rect.left:0)+(width-imageW)*ax
   const startY=Math.max((fromHero?rect.top:0)+(height-imageH)*ay,Math.min(0,H-imageH))
   const cx=startX+(x+w/2)*imageW, cy=startY+(y+h/2)*imageH
   const dims:Record<string,number>={
    "--iw":imageW,"--ih":imageH,"--ox":startX,"--oy":startY,
    "--dx":x*imageW,"--dy":y*imageH,"--dw":w*imageW,"--dh":h*imageH,
    "--travel-x":W/2-cx,"--travel-y":H/2-cy,
    "--lift":Math.min(18,H*.017),"--depth":Math.max(W,H)*.92
   }
   for(const [key,value] of Object.entries(dims))stage.style.setProperty(key,value+"px")
   stage.style.setProperty("--hinge",model===2?"100%":"0%")
   stage.style.setProperty("--swing",model===2?"99deg":"-99deg")
   stage.style.setProperty("--bend",model===2?"-2.8deg":"2.8deg")
   if(fromHero&&rect.bottom<H*.85)stage.dataset.short="true"
   ready()
  }
  Promise.all([wall.decode(),room.decode()]).then(prepare,stop)
  window.addEventListener("resize",stop)
  motion.addEventListener("change",stop)
  return ()=>{
   cancelled=true
   clearTimeout(timeout)
   window.removeEventListener("resize",stop)
   motion.removeEventListener("change",stop)
  }
 },[model,metal,photo,ready,finish])
 return <div className="doorway" aria-hidden="true" ref={view}>
  <div className="entry-travel" onAnimationEnd={e=>{if(e.target===e.currentTarget)finish()}}>
   <div className="entry-plane">
    <img alt="" className="entry-wall" src={photo} ref={facade} fetchPriority="high"/>
    {photo==="/bilder/ett-plat.webp"&&<img alt="" src="/bilder/ett-skylt.png"/>}
    <div className="entry-jamb"/>
    <div className="entry-glass">
     <img alt="" src={photo}/>
     <i/>
    </div>
   </div>
  </div>
 </div>
}
