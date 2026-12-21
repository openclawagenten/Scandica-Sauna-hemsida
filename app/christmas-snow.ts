// Återanvänd tre optiska djup. Flingorna närmast kameran är mjukast.
function flake(focus:number){
 const sprite=document.createElement("canvas")
 sprite.width=sprite.height=32
 const c=sprite.getContext("2d")!
 c.translate(16,16)
 c.rotate(-.2)
 c.scale(.83,1)
 const glow=c.createRadialGradient(0,0,0,0,0,16)
 glow.addColorStop(0,"#fff")
 glow.addColorStop(focus,"#f7faffc0")
 glow.addColorStop(1,"#f3f8ff00")
 c.fillStyle=glow
 c.fillRect(-16,-16,32,32)
 return sprite
}

export function makeSnow(){
 const soft=flake(.15),sharp=flake(.55),distant=flake(.36)
 const random=Math.random
 const flakes=Array.from({length:500},()=>{
  const depth=random(),near=depth>.94,far=depth<.52
  return {
   sprite:near?soft:far?distant:sharp,
   x:random(),y:random(),phase:random()*Math.PI*2,
   speed:28+82*depth*depth+random()*21,
   size:near?6+random()*5:2+depth*2.7+random(),
   opacity:(near ? .3 : far ? .41 : .65)*(1+random()*.5)
  }
 })
 return (ctx:CanvasRenderingContext2D,w:number,h:number,t:number,night:boolean)=>{
  const count=Math.min(flakes.length,Math.round(48+w*h/3100))
  const wind=t*.17+.44*Math.sin(t*.68)
  ctx.save()
  for(let i=0;i<count;i++){
   const f=flakes[i]
   const sway=Math.sin(t*(.66+f.x)+f.phase)
   const x=(f.x*(w+32)+f.speed*wind+10*sway+16)%(w+32)-16
   const y=(f.y*(h+32)+t*f.speed)%(h+32)-16
   ctx.globalAlpha=f.opacity*(night ? .89 : 1)*(.87+.13*sway)
   ctx.drawImage(f.sprite,x-f.size/2,y-f.size/2,f.size,f.size)
  }
  ctx.restore()
 }
}
