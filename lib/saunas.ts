export const phone="+46 70 638 86 22", call="tel:"+phone.replaceAll(" ",""), mail="info@scandica.se";
export const picture=(file:string)=>"/bilder/"+file+".webp"
export const money=(price:number)=>new Intl.NumberFormat("sv-SE").format(price)+" kr"
export const shortModelName=(id:number)=>"Bastu "+id
export const modelName=(id:number)=>"Scandica "+shortModelName(id)
export const finishName=(metal:boolean)=>metal?"Falsad plåt":"Träpanel"
export const heatName=(fire:boolean)=>fire?"Vedeldad":"Eluppvärmd"
export const colourName=(brown:boolean)=>brown?"Brunt trä":"Svart trä"
export function productUrl(id:number,metal=false,fire=false,brown=false){
 const params=[metal?"fasad=plat":"",fire?"varme=ved":"",brown?"farg=brun":""].filter(Boolean).join("&")
 return "/bastu/scandica-sauna-"+id+(params?"?"+params:"")
}
export const models=[
 {id:1,base:119000, width:"3,20", depth:"2,30",height:"2,50",area:"7,36", heading:"Med förrum",searchTitle:"utomhusbastu med förrum och panoramafönster", short:"Separat förrum och panoramafönster", text:"Kliv in i ett eget förrum och lämna skor och handduk där innan du öppnar dörren till värmen. Från lavarna har du fri sikt genom det två meter breda fönstret.",door:"Via separat förrum",extra:"När du väljer en bastustuga med förrum kan du låta entrén vetta mot gången från huset och panoramafönstret mot utsikten. Ange gärna i din förfrågan om du vill ha förrummet på höger eller vänster sida.",woodCover:"ett-tra",metalCover:"ett-plat"},
 {id:2,base:89000,width:"2,30", depth:"2,00",height:"2,50",area:"4,60",heading:"Panorama",searchTitle:"panoramabastu med helglasad front",short:"Helglasad front och entré på sidan",text:"Här sitter dörren på sidan så att hela fronten kan öppna sig mot utsikten. Vänd det två meter breda fönstret mot sjön, skogen eller din favoritplats i trädgården.",door:"På sidan",extra:"Ställ ut en stol där laven ska vara och prova utsikten i sitthöjd. På den här panoramabastun sitter dörren på sidan, så hela glasfronten kan vetta mot trädgården. Lämna fri plats för entrén även intill en häck eller husvägg.",woodCover:"tva-tra",metalCover:"tva-plat"},
 {id:3,base:79000,width:"2,00",depth:"2,00",height:"2,50",area:"4,00",heading:"Kompakt",searchTitle:"bastukub 2 × 2 m för upp till 4 personer",short:"Fyra sittplatser på fyra kvadratmeter",text:"Vår minsta bastu har plats för upp till fyra personer. Med glasdörr och fönster på framsidan blir det lätt att hitta en plats även i en mindre trädgård.",door:"På framsidan",extra:"Den här bastukuben tar upp 2 × 2 meter. Fönstret och dörren sitter på samma vägg, så du behöver ingen gång längs sidan för att ta dig in. Planera för fri yta framför glasdörren.",woodCover:"tre-tra",metalCover:"tre-plat"}
]
export type Model=typeof models[number]
export const metalSupplement=4000
export const woodSupplement=12500
// Endast modellens grundpris rabatteras. Tilläggen har egna fasta priser.
export const winterOffer=true
export const winterDiscount=8
export function saving(model:Model){
 return winterOffer?Math.round(model.base*winterDiscount/100):0
}
export function cost(model:Model,metal:boolean,fire=false){
 return model.base-saving(model)+(metal?metalSupplement:0)+(fire?woodSupplement:0)
}
export function size(model:Model){return model.width+" × "+model.depth+" m"}
export function facade(metal:boolean,brown=false){
 const finish=brown?"brun":"svart"
 return metal?"Svart falsad plåt på sidor och baksida. Fronten har "+finish+" panel i skandinavisk gran.":"19 mm "+finish+" panel i skandinavisk gran runt hela bastun."
}
export function stove(model:Model,fire:boolean){
 return fire?"Vedkamin och skorstenspaket ingår i det visade priset.":"Harvia Cilindro 9 kW med Wi-Fi ingår."
}
export function cover(m:Model,metal:boolean,fire=false,brown=false,night=true){
 return (metal?m.metalCover:m.woodCover)+(brown?"-brun":"")+(fire?"-ved":"")+(night?"-kvall":"-dag")
}
export function heroPhoto(index:number,night:boolean){
 const model=models[index]
 return picture(model.id===1&&night?"ett-plat":cover(model,true,false,false,night))
}
export function inside(id:number,fire=false){
 return "insida-"+id+(fire?"-ved":"")
}
export type Shot={file:string,caption:string,position?:string,detail?:string,actual?:boolean,contain?:boolean}
export function gallery(model:Model,metal:boolean,fire=false,brown=false,night=true):Shot[]{
 const front={file:cover(model,metal,fire,brown,night),caption:[finishName(metal),colourName(brown),heatName(fire),night?"Kväll":"Dag"].join(" · "),position:metal&&model.id===1?"94% 50%":"50% 50%"}
 const interior={file:inside(model.id,fire),caption:"Utsikt från laven · "+(fire?"Vedkamin":"Elaggregat")}
 const led={file:"led-bla",caption:"Exempel på tillval · Blå LED-belysning under laven",actual:true,contain:true}
 const panels={...front, caption:metal?"Detalj · Stående falsar":"Detalj · Liggande granpanel",detail:model.id===3?(metal?"41% 48%":"28% 50%"):model.id===1?"92% 52%":"70% 53%"}
 const bench={...front,caption:"Lavar i två nivåer med sittytor i al",detail:model.id===3?"64% 59%":model.id===1?"63% 63%":"40% 62%"}
 if(model.id===1){
  const wood=[{file:"ett-ved",caption:"Vedkamin och skorsten",actual:true},{file:"kamin",caption:"Vedeldat utförande",actual:true}]
  return [front,interior,{file:"forrum",caption:"Förrum med sittbänk och takspotlight"},led,...(fire?wood:[]),{file:"ett-fram",caption:"Front och förrum",contain:true},...(metal?[panels]:[]),bench,...(!fire?wood:[])]
 }
 if(model.id===2) return [
   front,interior,{file:"tva-kvall",caption:"Panoramafönster i kvällsljus"},led,
   {file:"tva-brun-sida",caption:"Brun träpanel och glasdörr på sidan",actual:true},
   {file:"tva-brun-front",caption:"Brun träpanel och panoramafönster",actual:true},
   {file:"tva-fram",caption:"Helglasad front med två raka lavar",contain:true},
   {file:"tva-verkstad",caption:"Falsad plåt och entré på sidan",actual:true},panels,bench
 ]
 return [front,interior,
  {file:"tre-svart",caption:"Svart träpanel och entré på framsidan",actual:true,contain:true},led,
  {file:"tre-ljus",caption:"Detalj av glasdörren och den ljusa träpanelen",actual:true,contain:true},
  {file:"tre-fram",caption:"Fast fönster och helglasdörr",contain:true},
  {file:"tre-kvall",caption:"Falsad plåt i skymning"},{file:"tre-skog",caption:"Trädgård i kvällssol"},
  {file:"tre-original",caption:"Falsad plåt · Fasad",actual:true,contain:true},{file:"tre-sida",caption:"Falsad plåt · Sidovy",actual:true,contain:true},
  ...(!metal?[panels,bench]:[])]
}
export function specs(m:Model,metal:boolean,fire:boolean,brown=false){
 return [
  ["Yttermått",[m.width,m.depth,m.height].join(" × ")+" m (B × D × H)"],
  ["Byggarea",m.area+" m²"],["Entré",m.door],
  ["Glas",m.id===3?"8 mm härdat glas i fönster och dörr":"200 × 195 cm panoramafönster. Fönster och dörr i 8 mm härdat glas"],
  ["Stomme","Skandinavisk gran, 95 × 45 mm"],["Fasad",facade(metal,brown)],
  ["Interiör","19 mm granpanel och 28 mm golvbrädor"],["Isolering","100 mm stenull i väggar och tak"],
  ["Lavar","Två raka lavar med sittytor i al"],
  ["Ventilation","Två ventilationskanaler"],["Underrede",m.id===1?"Sex stöd i trä":"Fyra stöd i trä"],
  ["Värmekälla",stove(m,fire)]
 ]
}
export const questions=[
 ["Vad ingår i priset?","Grundpriset gäller en isolerad bastu med träfasad, härdat glas, lavar i två nivåer, termometer, hygrometer, timglas och elaggregat med Wi-Fi. Frakt, lyft, markarbete, installation och tillval ingår inte. Räkna även med bastusten. Vi specificerar vad som ingår i din offert.","price"],
 ["Hur skiljer sig fasaderna åt?","Med träpanel får du liggande granpanel runt hela bastun. Väljer du falsad plåt kläs sidorna och baksidan med plåt med stående falsar. Fronten behåller sin träpanel. Du kan välja svart eller brunt trä till båda utförandena."],
 ["Kan jag välja ved i stället för el?","Ja. På alla tre modeller kan du byta elaggregatet mot en vedkamin med skorstenspaket för "+money(woodSupplement)+" extra. Välj Vedeldad på modellsidan så uppdateras priset direkt.","heat"],
 ["Hur förbereder jag platsen?","Mät både platsen där bastun ska stå och vägen dit. Bastun behöver ett plant, stabilt underlag. Vi går igenom stödpunkter, lossning och eventuellt kranlyft med dig innan du beställer. Kontrollera med din kommun vad som gäller för placeringen och en eventuell eldstad.","cube"],
 ["Vad kostar frakt och när får jag min bastu?","Det beror på modell, leveransort och hur nära platsen vi kan komma med transporten. Ange ditt postnummer och beskriv gärna infarten. Du får leveranstid, frakt och uppgifter om lossning i offerten innan du beställer.","delivery"],
 ["Vilket trä är bastun byggd av?","Stommen är av skandinavisk gran med reglar på 95 × 45 mm. Invändigt kläs bastun med 19 mm granpanel och golvet har 28 mm tjocka brädor."],
 ["Hur går köpet till?","Välj modell, fasad och värmekälla och skicka en kostnadsfri offertförfrågan. Vi går igenom leverans och tillval och skickar en personlig offert. Först när du godkänner pris och villkor och slutför beställningen i offerten blir köpet bindande."]
] as const
