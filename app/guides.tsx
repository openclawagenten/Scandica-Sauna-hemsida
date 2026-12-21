import {Header, Footer, ModelPrice} from "./common"
import {street} from "./visit"
import {cover, cost, metalSupplement, modelName, models, money, picture, productUrl, woodSupplement} from "../lib/saunas"
import "./guides.css"

const [foyer, panorama, cube] = models

function CubeGuide(){
 return <>
  <h2>Vad är en bastukub?</h2>
  <p>En bastukub är en fristående bastubod med raka väggar och en kompakt, kantig form. Du kan också stöta på namnen Bastu Cube och Sauna Cube. När du jämför modeller är det framför allt yttermåtten, dörrens placering och utrymmet på lavarna som avgör hur bastun passar hemma hos dig.</p>
  <h2>Prova måtten i trädgården</h2>
  <p>Markera en kvadrat på 2 × 2 meter med fyra pinnar och ett snöre. Det är byggytan för <a className="text-link" href={productUrl(cube.id)}>Scandica Bastu 3</a>. Den är {cube.height} meter hög och har två lavar med sittytor i al för upp till fyra personer. Väggarna och taket är isolerade med 100 mm stenull.</p>
  <p>Ställ en stol innanför markeringen där lavarna ska vara och sätt dig ner. Vad ser du genom fönstret? Gå sedan från huset till den tänkta entrén. Finns det plats att öppna glasdörren och gå förbi när någon står utanför?</p>
  <h2>Vill du ha hela fronten i glas?</h2>
  <p>På Bastu 3 delar fönstret och dörren på framsidan. Med 30 cm extra bredd får du plats med <a className="text-link" href={productUrl(panorama.id)}>Bastu 2 med panoramafönster</a>. Den har samma djup och ingång på sidan. Vill du kunna byta om under tak har <a className="text-link" href={productUrl(foyer.id)}>Bastu 1 ett separat förrum</a> som du kan välja till höger eller vänster.</p>
  <h2>Från markering till leverans</h2>
  <p>Kontrollera var transporten kan stanna och mät avståndet till den tänkta platsen. Ta gärna ett foto av infarten och notera smala passager. Då blir det lättare att bedöma om det behövs ett kranlyft. Kommunen kan svara på vad som gäller för placeringen på just din tomt.</p>
 </>
}

function HeatGuide(){
 return <>
  <h2>För ett bastubad efter jobbet</h2>
  <p>Vill du slippa bära ved och passa en eld? I grundpriset för alla tre modellerna ingår ett elaggregat av modellen Harvia Cilindro på 9 kW med Wi-Fi. Med elaggregatet kan du ställa in temperaturen och styra uppvärmningen via mobilen. Bastustenar väljer du separat.</p>
  <h2>För dig som gärna tänder en brasa</h2>
  <p>Med ved blir upptändningen en del av bastubadet. Du styr värmen genom att lägga på ved och behöver ha plats för torr ved nära bastun. Tänk på vägen mellan vedboden och utebastun en mörk vinterkväll. Kan du ställa ner vedkorgen och öppna dörren utan att kliva av gången?</p>
  <p>Du kan byta elaggregatet mot en vedkamin med skorstenspaket för {money(woodSupplement)} extra på varje modell. Kontrollera med kommunen vad som gäller för eldstaden och räkna in installationen när du jämför priserna.</p>
  <h2>Samma bastu med två olika aggregat</h2>
  <p>Jämför <a className="text-link" href={productUrl(panorama.id)}>Bastu 2 med elaggregat</a> och <a className="text-link" href={productUrl(panorama.id,false,true)}>Bastu 2 med vedkamin</a>. Titta på bilderna från laven för att se var aggregatet hamnar i förhållande till dörren och den stora glasfronten. På modellsidan kan du växla mellan el och ved utan att välja om fasad eller färg.</p>
 </>
}

function PriceGuide(){
 return <>
  <h2>Pris per modell med elaggregat</h2>
  <p>Priserna nedan gäller en isolerad utomhusbastu med träpanel, lavar i två nivåer och ett elaggregat av modellen Harvia Cilindro på 9 kW med Wi-Fi. Moms ingår. Frakt och arbete på plats tillkommer.</p>
  <ul>{models.map(m=><li key={m.id}>
   <a className="text-link" href={productUrl(m.id)}>{modelName(m.id)} · {m.heading}</a>
   <ModelPrice m={m} metal={false}/>
  </li>)}</ul>
  <h2>Hur mycket kostar tillvalen?</h2>
  <p>Falsad plåt på sidor och baksida kostar {money(metalSupplement)} extra. Vill du ha en vedeldad bastu kostar bytet till vedkamin med skorstenspaket {money(woodSupplement)}. Båda tilläggen är desamma för alla tre modellerna.</p>
  <p>Om du väljer <a className="text-link" href={productUrl(panorama.id,true,true)}>Bastu 2 med plåtfasad och vedkamin</a> blir priset {money(cost(panorama,true,true))} inklusive moms före övriga tillval och leverans. Du kan ändra dina val på modellsidan och se hur priset påverkas direkt.</p>
  <h2>Vad behöver du lägga till i budgeten?</h2>
  <p>Räkna med bastustenar, underlag, transport, eventuellt kranlyft och installation. Två tomter på samma gata kan kräva olika stora lyft beroende på hur nära lastbilen kan komma. Ange postnummer, avstånd från körbar väg och eventuella hinder när du begär offert.</p>
  <p>Läs <a className="text-link" href="/kopvillkor">köpvillkoren</a> och jämför vad som ingår i leveransen innan du bestämmer dig. Du kan också <a className="text-link" href="/#visning">se visningsbastun på {street} i Ullared</a>.</p>
 </>
}

export const guides = {
 cube: {
  path:"/bastuguide/bastukub", title:"Bastukub på 2 × 2 m – mått och placering",
  link:"Så placerar du en bastukub i trädgården",
  intro:"Hur liten kan en bastu vara och ändå rymma fyra personer? Med en yta på fyra kvadratmeter kan dörrens placering göra större skillnad än du tror.",
  image:cover(cube,false,false,false,false), alt:"Scandica Bastu 3 med fönster och glasdörr på framsidan",
  Body:CubeGuide, action:"Se Bastu 3 och pris", href:productUrl(cube.id)
 },
 heat: {
  path:"/bastuguide/vedeldad-bastu-eller-el", title:"Vedeldad bastu eller elbastu?",
  link:"Jämför vedeldad bastu och elbastu",
  intro:"Vill du styra bastun från mobilen eller njuta av ljudet från en sprakande brasa? Jämför hur du värmer upp bastun och vad som ingår i priset.",
  image:"insida-1-ved", alt:"Utsikt från laven i Scandica Bastu 1 med vedkamin",
  Body:HeatGuide, action:"Jämför modellerna", href:"/#modeller"
 },
 price: {
  path:"/bastuguide/pris-utomhusbastu", title:"Vad kostar en utomhusbastu?",
  link:"Jämför priser och räkna på tillval",
  intro:"Ska du köpa en utomhusbastu? Se priserna för tre modeller, räkna på tillval och ta reda på vilka kostnader som beror på din tomt.",
  image:cover(foyer,false,false,false,false), alt:"Scandica Bastu 1 med träpanel och förrum i dagsljus",
  Body:PriceGuide, action:"Välj modell och begär offert", href:"/#modeller"
 }
}

type Guide = typeof guides[keyof typeof guides]
export function GuidePage({guide}:{guide:Guide}){
 const {Body}=guide
 return <><Header/><main id="innehall" className="section narrow">
  <article className="buying-guide stack">
   <a href="/#guide" className="kicker">Bastuguiden</a>
   <h1>{guide.title}</h1>
   <p>{guide.intro}</p>
   <img fetchPriority="high" src={picture(guide.image)} alt={guide.alt}/>
   <Body/>
   <a className="pill dark" href={guide.href}>{guide.action}</a>
   <aside className="stack" aria-label="Fler guider">
    {Object.values(guides).filter(g=>g!==guide).map(g=><a key={g.path} className="text-link" href={g.path}>{g.link}</a>)}
   </aside>
  </article>
 </main><Footer/></>
}
