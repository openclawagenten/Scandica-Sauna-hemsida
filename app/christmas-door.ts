// Glasdörren i ett-plat och ett-plat-dag. Alla mått är i fotots egna 1672 × 941 px.
type Point=[number,number]
type Context=CanvasRenderingContext2D

// Rotera runt vänster gångjärn före perspektivprojektionen. u går tvärs över
// glaset, z längs normalen. Även nissens hand följer samma bana.
function doorPlane(open:number){
 const a=1.79*open,c=Math.cos(a),s=Math.sin(a)
 return (u:number,y:number,z=0):Point=>{
  const x=u*c-z*s,depth=u*s+z*c,scale=1/(1-.032*x-.095*depth)
  return [784+(102*x-49*depth)*scale,494+(y-494)*scale]
 }
}
export function knob(open:number):Point{
 return doorPlane(open)(.91,508,.18)
}

function polygon(ctx:Context,...points:Point[]){
 ctx.beginPath()
 ctx.moveTo(...points[0])
 for(let i=1;i<points.length;i++)ctx.lineTo(...points[i])
 ctx.closePath()
}
function line(ctx:Context,a:Point,b:Point,width:number,color:string){
 ctx.strokeStyle=color
 ctx.lineWidth=width
 ctx.beginPath()
 ctx.moveTo(...a)
 ctx.lineTo(...b)
 ctx.stroke()
}
function interior(ctx:Context,img:HTMLImageElement,open:number,night:boolean){
 // Fotot visar redan rummet genom glaset. Frilägg panelen bakom
 // beslagen med intilliggande trä och tona bort den fasta speglingen.
 ctx.save()
 polygon(ctx,[784,327],[888,322],[889.5,694.5],[785,688])
 ctx.clip()
 for(const y of [368,649])ctx.drawImage(img,784,y-20,16,14,784,y-7,16,14)
 ctx.drawImage(img,828,499,31,20,862,499,31,20)
 ctx.drawImage(img,858,327,14,8,874,325,14,8)
 const light=Math.min(1,open*4)
 if(!night){
  ctx.save()
  ctx.globalAlpha*=light
  ctx.translate(800,445)
  ctx.scale(1,-1)
  ctx.drawImage(img,800,540,88,122,0,0,88,122)
  ctx.restore()
 }
 ctx.globalAlpha*=light
 const glow=ctx.createLinearGradient(799,690,871,329)
 glow.addColorStop(0,night?"#ffad5288":"#f6b8673a")
 glow.addColorStop(.6,night?"#ff992d3a":"#fdb26838")
 glow.addColorStop(1,"#e1984f11")
 ctx.fillStyle=glow
 ctx.fillRect(780,320,115,380)
 const shadow=ctx.createLinearGradient(784,0,889,0)
 shadow.addColorStop(0,"#3215009a")
 shadow.addColorStop(.11,"#42230622")
 shadow.addColorStop(.44,"#652a0900")
 shadow.addColorStop(.91,"#36110500")
 shadow.addColorStop(1,"#23070050")
 ctx.fillStyle=shadow
 ctx.fillRect(780,320,115,380)
 ctx.restore()
 // Ljusspill från tröskeln på trädäcket.
 if(night){
  ctx.save()
  ctx.globalAlpha*=open
  ctx.translate(838,730)
  ctx.transform(1,.056,-.88,.43,0,0)
  const spill=ctx.createRadialGradient(0,0,5,0,0,105)
  spill.addColorStop(0,"#ffaf6566")
  spill.addColorStop(.48,"#ff983428")
  spill.addColorStop(1,"#ff871500")
  ctx.fillStyle=spill
  ctx.fillRect(-106,0,212,106)
  ctx.restore()
 }
}
function handle(ctx:Context,img:HTMLImageElement,from:Point,to:Point,night:boolean){
 line(ctx,from,to,10,"#563117")
 line(ctx,from,to,8,night?"#9e592a":"#c88a4e")
 line(ctx,[from[0],from[1]-3],[to[0],to[1]-3],1.3,night?"#f5ac60":"#ffeaba")
 const [x,y]=to
 ctx.save()
 ctx.beginPath()
 ctx.ellipse(x,y,6.65,7,0,0,Math.PI*2)
 ctx.clip()
 ctx.drawImage(img,864.5,500.5,15,16,x-7.5,y-8,15,16)
 ctx.restore()
}
export function drawDoor(ctx:Context,img:HTMLImageElement,open:number,night:boolean,behind?:()=>void){
 if(open<=0||!img.naturalWidth){behind?.();return}
 ctx.save()
 interior(ctx,img,open,night)
 behind?.()
 const p=doorPlane(open)
 const top=p(1,327),bottom=p(1,688),width=top[0]-784
 const base=p(.91,508)
 const front=p(.91,508,.18),back=p(.91,508,-.1)
 const outward=width>=0
 ctx.save()
 ctx.beginPath()
 ctx.rect(660,490,228,40)
 ctx.clip()
 handle(ctx,img,base,outward?back:front,night)
 ctx.restore()
 // Vid flack vinkel ger glaset en kraftigare spegling. Låt träd och
 // himmel glida förbi i glaset medan dörren svänger.
 const amount=Math.min(1,open*6)
 const glint=(1-Math.min(1,Math.abs(width)/106))**2
 ctx.save()
 ctx.globalAlpha*=amount
 polygon(ctx,[784,327],top,bottom,[784,688])
 ctx.clip()
 if(Math.abs(width)>1){
  ctx.save()
  ctx.globalAlpha*=(.185+.08*Math.tanh(-width/25))+glint*.42
  ctx.translate(784,0)
  ctx.scale(Math.sign(width),1)
  ctx.drawImage(img,18+open*282,0,180,820,0,258,Math.abs(width),460)
  ctx.restore()
 }
 const tint=ctx.createLinearGradient(784,307,top[0],706)
 tint.addColorStop(0,night?"#7a92a22c":"#a1cae733")
 tint.addColorStop(.55,"#25353016")
 tint.addColorStop(1,night?"#f99e4236":"#91673826")
 ctx.fillStyle=tint
 ctx.fillRect(663,294,240,430)
 ctx.restore()
 line(ctx,top,bottom,2.7,"#182626bc")
 line(ctx,top,bottom,1,night?"#ffcf9cbe":"#e6f4ffce")
 for(const [a,b] of [[[784,327],top],[[784,688],bottom]] as [Point,Point][]){
  line(ctx,a,b,2,"#120e0c75")
  line(ctx,a,b,.9,"#f8f2dabe")
 }
 for(const y of [368,649]){
  line(ctx,[784,y],p(.13,y),8,night?"#474244":"#b3c5d3")
  line(ctx,[784,y-3],p(.13,y-3),1,night?"#d7ad85":"#f0faff")
  line(ctx,[784,y-7],[784,y+7],3.7,night?"#494647":"#a1adb4")
  line(ctx,[783,y-6],[783,y+6],1.2,"#efdfcfaa")
 }
 handle(ctx,img,base,outward?front:back,night)
 ctx.restore()
}
