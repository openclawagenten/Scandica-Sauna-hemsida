"use client"
import {useEffect,useRef,type CSSProperties,type ReactNode} from "react"
import {inside,picture} from "@/lib/saunas"

const grain=picture("gran-natur")
const eased=(start:number,end:number,t:number)=>{
 const n=Math.min(1,Math.max(0,(t-start)/(end-start)))
 return n*n*(3-2*n)
}
const time=2250

export function roomFiles(hall:boolean,id:number,fire:boolean){
 return {
  wide:picture(hall?"forrum":inside(id,fire)),
  tall:picture(hall?"portrait-forrum":"portrait-"+id+(fire?"-ved":""))
 }
}
export function passageFiles(fire:boolean){
 const tall=window.matchMedia("(max-aspect-ratio: 5/4)").matches
 return [grain,picture(inside(1,fire)),picture("forrum"),
  ...(tall?[picture("portrait-forrum"),roomFiles(false,1,fire).tall]:[])]
}

// Surfaces are in a common room coordinate system. The lake is at z=0,
// the partition at x=0 and the interior door spans z=130 to z=555.
type FaceProps={
 p:[number,number,number],size:[number,number],ry?:number,rx?:number,
 kind?:string,children?:ReactNode
}
function Face({p,size,ry=0,rx=0,kind="",children}:FaceProps){
 const [x,y,z]=p
 return <div className={"pass-face "+kind} style={{
  width:size[0],height:size[1],
  "--placement":"translate3d("+x+"px,"+y+"px,"+z+"px) rotateY("+ry+"deg) rotateX("+rx+"deg)"
 } as CSSProperties}>{children}</div>
}

function Rooms(){
 return <>
  {/* Viewed from the benches, the exterior door is right of the window.
      Both openings share one plane. Only the internal door swings. */}
  <Face kind="lake-front" p={[-1050,0,0]} size={[1620,1080]}>
   <div className="suite-window"/>
   <div className="porch-front">
    <div className="porch-entrance"><div className="oak-knob"/></div>
   </div>
  </Face>
  <Face kind="suite-wall suite-outer" p={[-1050,0,0]} size={[1170,1080]} ry={-90}/>
  <Face kind="suite-wall" p={[-1050,0,1170]} size={[1050,1080]}/>
  <Face kind="suite-timber suite-ceiling" p={[-1050,0,0]} size={[1050,1170]} rx={90}/>
  <Face kind="suite-timber suite-floor" p={[-1050,1080,0]} size={[1050,1170]} rx={90}/>
  {[1,0].map(n=><div className="pass-assembly" key={n}>
   <Face kind="suite-seat" p={[-1050,840-220*n,640+260*n]} size={[1026,260]} rx={90}/>
   <Face kind="suite-slat" p={[-1050,840-220*n,640+260*n]} size={[1026,222]}/>
  </div>)}

  <Face kind="porch-end" p={[570,0,1170]} size={[570,1080]} ry={180}/>
  <Face kind="porch-panel" p={[570,0,0]} size={[1170,1080]} ry={-90}/>
  <Face kind="porch-floor" p={[0,1080,0]} size={[570,1170]} rx={90}/>
  <Face kind="porch-ceiling" p={[0,0,0]} size={[570,1170]} rx={90}>
   <div className="porch-light"/>
  </Face>
  <Face kind="porch-bench" p={[0,842,937]} size={[570,233]} rx={90}/>
  <Face kind="porch-bench" p={[0,842,937]} size={[570,44]}/>

  {[-24,24].map(x=><div className={"pass-assembly partition "+(x<0?"sauna-side":"porch-side")} key={x}>
   <Face kind={x<0?"suite-wall":"porch-panel"} p={[x,0,0]} size={[131,1080]} ry={-90}/>
   <Face kind={x<0?"suite-wall":"porch-panel"} p={[x,0,554]} size={[616,1080]} ry={-90}/>
   <Face kind={x<0?"suite-wall":"porch-panel"} p={[x,0,130]} size={[425,96]} ry={-90}/>
   <Face kind="pass-moulding" p={[x*1.07,67,103]} size={[481,29]} ry={-90}/>
   <Face kind="pass-moulding" p={[x*1.07,96,103]} size={[29,984]} ry={-90}/>
   <Face kind="pass-moulding" p={[x*1.07,96,553]} size={[29,984]} ry={-90}/>
  </div>)}
  <Face kind="pass-reveal" p={[-25,94,130]} size={[50,987]}/>
  <Face kind="pass-reveal" p={[-25,94,555]} size={[50,987]}/>
  <Face kind="pass-reveal" p={[-25,94,130]} size={[50,425]} rx={90}/>
  <Face kind="pass-sill" p={[-25,1080,130]} size={[50,425]} rx={90}/>
  <div className="pass-leaf">
   <div className="pass-reflection"/>
   <div className="pass-metal top-hinge"/><div className="pass-metal lower-hinge"/>
   <div className="pass-pin"/>
   <div className="oak-knob inner-knob"/><div className="oak-knob outer-knob"/>
  </div>
 </>
}

type Props={fire:boolean,arrive:()=>void,finish:()=>void}
export function Passage({fire,arrive,finish}:Props){
 const scene=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const root=scene.current!
  const camera=root.querySelector<HTMLElement>(".pass-camera")!
  const glass=root.querySelector<HTMLElement>(".pass-leaf")!
  const pictureLayer=root.parentElement!.querySelector<HTMLElement>(".room-scene")!
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)")
  if(reduced.matches){finish();return}
  let frame=0,stopped=false,swapped=false
  const stop=()=>{if(!stopped)finish()}
  let deadline=window.setTimeout(stop,4000)
  const length=Math.max(root.clientHeight*.475,root.clientWidth*.50)
  const frameRatio=Math.min(1,root.clientWidth/root.clientHeight)

  function draw(t:number){
   // Both views face away from one another. The camera makes two right
   // quarter-turns, crossing perpendicular to the shared wall between them.
   const x=-528+344*eased(.01,.46,t)+471*eased(.31,.9,t)
   const z=865-511*eased(0,.47,t)-190*eased(.64,1,t)
   const y=506-35*eased(.07,.53,t)+57*eased(.58,1,t)
   const yaw=76*eased(.025,.508,t)+40*eased(.33,.71,t)+64*eased(.505,.972,t)
   const swing=eased(.105,.438,t)
   const tilt=-1.85*Math.sin(2*Math.PI*t)
   // Project each face independently. Explicit layers keep a near jamb
   // from cutting the opposite wall in half as it passes behind the eye.
   camera.classList.toggle("hall-side",x>0)
   camera.style.setProperty("--view","perspective("+length+"px) translateZ("+length+"px) rotateZ("+tilt+"deg) rotateY("+yaw+"deg) translate3d("+(-x)+"px,"+(-y)+"px,"+(-z)+"px)")
   glass.style.setProperty("--placement","translate3d(27px,98px,132px) rotateY("+(-90+swing*89)+"deg)")
   glass.style.setProperty("--shine",String(40+swing*100)+"%")
   if(!swapped&&t>=.5){swapped=true;arrive()}

   // Match the static view at each endpoint. The actual frame and the
   // swinging pane stay in world space while the camera crosses the sill.
   const edge=Math.min(t,1-t)
   const blend=eased(.046,.125,edge)
   // The smaller field of view of a phone has less spare image on the
   // turning side. Keep the photo edge off screen throughout the dissolve.
   const lead=eased(0,.14,edge)
   const turn=(t<.5?1:-1)*4.3*frameRatio*lead
   const push=length*.19*lead
   pictureLayer.style.filter=blend>0&&blend<1?"blur("+12*blend*(1-blend)+"px)":"none"
   pictureLayer.style.opacity=String(1-blend)
   pictureLayer.style.transform=blend===1?"none":"perspective("+length+"px) translateZ("+length+"px) rotateZ("+(tilt*lead)+"deg) rotateY("+turn+"deg) translateZ("+(push-length)+"px)"
   root.style.opacity=String(eased(0,.045,edge))
  }

  const images=passageFiles(fire).map(src=>{const img=new Image();img.src=src;return img})
  Promise.all(images.map(img=>img.decode())).then(()=>{
   if(stopped)return
   clearTimeout(deadline)
   deadline=window.setTimeout(stop,time+400)
   const start=performance.now()
   const tick=(now:number)=>{
    if(stopped)return
    const t=Math.max(0,Math.min(1,(now-start)/time))
    draw(t)
    if(t<1)frame=requestAnimationFrame(tick)
    else stop()
   }
   frame=requestAnimationFrame(tick)
  },stop)
  reduced.addEventListener("change",stop)
  window.addEventListener("resize",stop)
  return ()=>{
   stopped=true
   clearTimeout(deadline)
   cancelAnimationFrame(frame)
   reduced.removeEventListener("change",stop)
   window.removeEventListener("resize",stop)
   pictureLayer.style.removeProperty("filter")
   pictureLayer.style.removeProperty("opacity")
   pictureLayer.style.removeProperty("transform")
  }
 },[fire,arrive,finish])
 return <div ref={scene} className="pass-space" aria-hidden="true" style={{
  "--sauna-view":"url("+picture(inside(1,fire))+")",
  "--hall-view":"url("+picture("forrum")+")",
  "--wood":"url("+grain+")"
 } as CSSProperties}>
  <div className="pass-camera"><Rooms/></div>
 </div>
}
