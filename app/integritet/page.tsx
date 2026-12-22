import {Header,Footer,ContactDetails} from "@/app/common"
import {mail} from "@/lib/saunas"

export const metadata={title:"Personuppgifter"}
export default function Page(){
 return <><Header/><main id="innehall" className="narrow section"><p className="kicker">Scandica Sauna</p><h1>Personuppgifter</h1>
 <div className="terms">
 <section><h3>Personuppgiftsansvarig</h3><p className="pre"><ContactDetails/></p></section>
 <section><h3>Besöksstatistik</h3><p>För att förbättra webbplatsen räknar vi sidvisningar, den första tryckningen eller tangenttryckningen på sidan, klick på telefonnummer och vägbeskrivningar samt hur ofta offertformuläret öppnas. Vi sparar bara summor per dag, sidtyp och länkkälla, till exempel en märkt länk från Google Maps. Vi sparar inga IP-adresser, sökord, knapptryckningars innehåll eller besökar-ID i dessa räknare och använder inga kakor för mätningen. Inkomna förfrågningar räknas separat per modell.</p></section>
 <section><h3>När du frågar om en bastu</h3><p>Vi använder ditt namn, din e-postadress, ditt telefonnummer, postnummer och dina val för att besvara din förfrågan och förbereda ett avtal med dig. Vi använder inte förfrågan för nyhetsbrev. Lämna inte personnummer, betaluppgifter eller känslig information i fritext.</p></section>
 <section><h3>När du lämnar en recension</h3><p>Vi sparar ditt betyg och eventuell rubrik, kommentar och datum för upplevelsen i butikens databas för att kunna förbättra våra bastur och vår service. Bara vi på Scandica Sauna kan läsa ditt svar i säljarpanelen. Undvik att skriva personuppgifter. Om du vill publicera ett omdöme på Trustpilot gör du det själv på deras webbplats. Vi skickar inte ditt svar dit.</p></section>
 <section><h3>Vid köp</h3><p>Om du beställer använder vi även din leveransadress och dina beställningsuppgifter för att fullgöra avtalet. Vi behandlar också uppgifter som krävs för att hantera ånger, reklamationer och våra rättsliga skyldigheter, exempelvis bokföring.</p></section>
 <section><h3>Lagring och mottagare</h3><p>Uppgifterna sparas i butikens databas. Leverantörer av webbdrift och e-post behandlar uppgifter för driften. När vi får en ny förfrågan aviserar Cloudflare oss via e-post. Aviseringen innehåller ärendets referensnummer, bastuval och grundpris. Dina kontaktuppgifter och din fritext stannar i säljarpanelen vid aviseringen. När det behövs för leveransen delar vi relevanta uppgifter med tillverkare och transportörer. Vi behåller uppgifterna så länge de behövs för ärendet, avtalet eller lagstadgade krav.</p></section>
 <section><h3>Dina rättigheter</h3><p>Du kan begära tillgång, rättelse, radering, begränsning och i tillämpliga fall dataportabilitet. Skriv till <a className="text-link" href={"mailto:"+mail}>{mail}</a>. Du kan också lämna klagomål till <a className="text-link" href="https://www.imy.se/">Integritetsskyddsmyndigheten</a>.</p></section>
 </div></main><Footer/></>
}
