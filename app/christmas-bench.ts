type Context=CanvasRenderingContext2D

// Handduken har ett fast läge i båda fotona. Beräkna frottén och vecken
// bara en gång per ljusläge, även om nissen fortsätter röra sig.
const cloths=new Map<boolean,HTMLCanvasElement>()
function towel(night:boolean){
 const saved=cloths.get(night)
 if(saved)return saved
 const canvas=document.createElement("canvas")
 canvas.width=320
 canvas.height=144
 const c=canvas.getContext("2d")
 if(!c)return canvas
 const fabric=c.createImageData(320,144)
 let seed=127
 const fiber=()=>((seed=Math.imul(seed,1664525)+1013904223|0)/4294967296)
 for(let row=0;row<144;row++){
  const y=row*.5-24
  for(let col=0;col<320;col++){
   const x=col*.5-80
   // Sitsen avsmalnar in mot väggen. Tygets nederkant följer bänken.
   const v=y-.026*x
   const u=x+Math.min(0,v)*1.13+Math.sin(v*.12)*.43
   if(Math.abs(u)>72||v< -15||v>44)continue
   const fold=Math.sin(u*.32+v*.025)+.45*Math.sin(u*.78+.35)+.63*Math.cos(u*.105)
   const hem=34+.8*Math.cos(u*.08)+.38*fold
   const noise=fiber()
   const edge=Math.min(63-Math.abs(u)+.5*fold,hem-v,v+11.4+.22*fold)
   const i=(row*320+col)*4
   if(edge+noise*.55<0){
    // Kontakt och mjuk skugga mot träet.
    const distance=Math.max(0,Math.abs(u+1)-63,v-hem-1.6)
    if(v> -11&&distance<7){
     fabric.data[i]=48
     fabric.data[i+1]=15
     fabric.data[i+3]=130*(1-distance/7)**2
    }
    continue
   }
   const band=hem-v
   const level=v<0?246+v*1.35:210+Math.max(0,35-8*v)
   const crease=(fold*13+7*Math.cos(u*.13+1.6))*Math.min(1,.27+Math.abs(v)*.043)
   const yarn=noise*27+fiber()*17+3*Math.sin(u*4.25)
   const stripe=band>5&&band<7||band>8&&band<9
   const value=level+crease+yarn-(stripe?66:0)-Math.max(0,1.8-edge)*14
   fabric.data[i]=value*1.06
   fabric.data[i+1]=value*(night ? .927 : .974)
   fabric.data[i+2]=value*(night ? .775 : .891)
   fabric.data[i+3]=255
  }
 }
 c.putImageData(fabric,0,0)
 cloths.set(night,canvas)
 return canvas
}

export function drawBench(ctx:Context,img:HTMLImageElement,night:boolean,drawElf:()=>void){
 ctx.save()
 // Glasets innerkant och aggregatet ligger framför både nissen och laven.
 ctx.beginPath()
 ctx.moveTo(976,304)
 ctx.lineTo(1345,282)
 ctx.lineTo(1345,718)
 ctx.lineTo(976,695)
 ctx.closePath()
 ctx.rect(1265,513,71,196)
 ctx.clip("evenodd")
 ctx.drawImage(towel(night),1054,563,160,72)
 ctx.save()
 drawElf()
 ctx.restore()
 // Bara lagret bakom glaset får värmen från bastun och en svag spegling av skogen.
 ctx.globalCompositeOperation="source-atop"
 const light=ctx.createLinearGradient(1070,365,1120,667)
 light.addColorStop(0,night?"#f9852224":"#faf0ce11")
 light.addColorStop(.55,night?"#ff8b301a":"#ffba600e")
 light.addColorStop(1,night?"#ff9b3733":"#ffb74c17")
 ctx.fillStyle=light
 ctx.fillRect(975,280,372,440)
 ctx.globalAlpha*=night ? .029 : .061
 if(img.naturalWidth)ctx.drawImage(img,82,0,548,741,975,280,372,440)
 ctx.restore()
}
