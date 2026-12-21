import {origin} from "@/lib/public-site"
import {models,productUrl} from "@/lib/saunas"

type EventName="visning"|"aktiv"|"telefon"|"karta"|"offert"
let count:((event:EventName)=>void)|undefined

function category(path:string){
  if(path==="/")return "hem"
  if(path==="/integritet"||path==="/kopvillkor")return "ovrigt"
  if(path.startsWith("/bastuguide/"))return "guide"
  const model=models.find(m=>productUrl(m.id)===path)
  return model?"bastu"+model.id:undefined
}

// Only the label on this landing page is used. No persistent attribution.
function source(){
  switch(new URLSearchParams(location.search).get("utm_source")?.toLowerCase()){
    case "google_business_profile":case "google_maps":return "profil"
    case "boendeiullared":case "bnb":return "boende"
    case "facebook":case "instagram":case "tiktok":return "social"
    default:return "ovrigt"
  }
}

export function openedInquiry(){count?.("offert")}

export function measure(path:string){
  const page=category(path)
  if(!page||location.origin!==origin||path!==location.pathname)return
  const endpoint="/api/statistik/"+page+"/"+source()+"/"
  count=event=>{
    if(document.visibilityState!=="visible")return
    void fetch(endpoint+event,{
      method:"POST",mode:"same-origin",credentials:"omit",referrerPolicy:"no-referrer",
      keepalive:true,headers:{"X-Scandica-Stats":"1"}
    }).catch(()=>{}) // A failed measurement must never prevent an inquiry.
  }
  function visible(){
    if(document.visibilityState!=="visible")return
    document.removeEventListener("visibilitychange",visible)
    count?.("visning")
  }
  document.addEventListener("visibilitychange",visible)
  visible()
  function activity(e:Event){
    if(!e.isTrusted||document.visibilityState!=="visible")return
    document.removeEventListener("pointerdown",activity,true)
    document.removeEventListener("keydown",activity,true)
    count?.("aktiv")
  }
  document.addEventListener("pointerdown",activity,{capture:true,passive:true})
  document.addEventListener("keydown",activity,true)
  document.addEventListener("click",e=>{
    if(!e.isTrusted||!(e.target instanceof Element))return
    const href=e.target.closest<HTMLAnchorElement>("a[href]")?.href
    if(href?.startsWith("tel:"))count?.("telefon")
    if(href?.startsWith("https://www.google.com/maps/dir/"))count?.("karta")
  },true)
}
