"use client"
import {useState} from "react"
import {ArrowUpRight,MapPin,MapPinned} from "lucide-react"
import {Modal,PhoneLink} from "./common"

export const street="Skattagårdsvägen 8"
const town="311 60 Ullared"
const directions="https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(street+", "+town+", Sverige")

function Map(){
 return <div className="visit-map">
  <a className="map-route" href={directions} target="_blank" rel="noopener noreferrer" aria-label="Öppna vägbeskrivning till Skattagårdsvägen 8 i Google Maps">
   <img src="/bilder/ullared-karta.svg" loading="lazy" alt="Karta över Ullared" width="1450" height="1000"/>
   <span className="map-pin"><MapPin size={42} fill="currentColor" aria-hidden="true"/></span>
  </a>
  <a className="map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMaps bidragsgivare</a>
 </div>
}
function Directions(){
 return <a className="pill dark" href={directions} target="_blank" rel="noopener noreferrer">Visa vägen <ArrowUpRight size={18}/></a>
}
function Invitation(){
 return <div className="visit-invitation">
  <p className="kicker">Visningsbastu i Ullared</p>
  <h2 id="visit-heading">Ta plats på <em>laven.</em></h2>
  <p>Du är varmt välkommen att se bastun hos oss i Ullared. Kliv in, provsitt lavarna i al och känn efter hur mycket plats ni behöver.</p>
  <address><MapPin size={23}/><div><strong>{street}</strong><br/>{town}</div></address>
  <Directions/>
 </div>
}
export function Visit(){
 return <section id="visning" aria-labelledby="visit-heading" className="limit section visit-ullared"><Invitation/><Map/></section>
}
export function VisitDialog({close}:{close:()=>void}){
 return <Modal close={close} label="Besök oss i Ullared" style="visit-dialog"><Map/><Invitation/></Modal>
}
export function VisitActions(){
 const [open,show]=useState(false)
 return <><div className="visit-actions">
  <button className="visit-button" type="button" onClick={()=>show(true)} aria-haspopup="dialog">
   <MapPinned size={21}/><span><b>Se bastun i Ullared</b>{street}</span>
  </button>
  <PhoneLink className="ask-us" prefix={<b>Ring oss på </b>}/>
 </div>
 {open&&<VisitDialog close={()=>show(false)}/>}
 </>
}
