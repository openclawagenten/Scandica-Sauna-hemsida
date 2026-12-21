import "./globals.css"
import "./showroom.css"
import "./tour.css"
import "./passage.css"
import "./lighting.css"
import "./campaign.css"
import {LightingProvider} from "./lighting"
import Home from "./page"
import Administration from "./administration/page"
import Withdrawal from "./angra/page"
import Privacy from "./integritet/page"
import Terms from "./kopvillkor/page"
import Quote from "./offert/page"
import Product from "./bastu/[slug]/product"
import Missing from "./not-found"
import {models,modelName,productUrl} from "../lib/saunas"
import {guides,GuidePage} from "./guides"

const pages=[
  {path:"/",title:"Utomhusbastu med el eller ved | Scandica Sauna",page:Home},
  {path:"/administration",title:"Säljarpanel",page:Administration,private:true},
  {path:"/angra",title:"Ångra köp",page:Withdrawal,private:true},
  {path:"/offert",title:"Din personliga offert",page:Quote,private:true},
  {path:"/integritet",title:"Personuppgifter",page:Privacy},
  {path:"/kopvillkor",title:"Köpvillkor och leverans",page:Terms},
  {path:"/404",title:"Sidan finns inte",page:Missing,private:true}
]

export const routes=[
  ...pages.map(({path,title,private:hidden})=>({path,title,hidden})),
  ...models.map(m=>({path:productUrl(m.id),title:modelName(m.id)+" – "+m.searchTitle,hidden:false})),
  ...Object.values(guides).map(g=>({path:g.path,title:g.title,hidden:false}))
]

export function Site({path,search=""}:{path:string,search?:string}){
  const Page=pages.find(item=>item.path===path)?.page??Missing
  const guide=Object.values(guides).find(g=>g.path===path)
  if(guide)return <LightingProvider><GuidePage guide={guide}/></LightingProvider>
  const m=models.find(model=>productUrl(model.id)===path)
  const params=new URLSearchParams(search)
  return <LightingProvider>{m?
    <Product m={m} startBrown={params.get("farg")==="brun"} startMetal={params.get("fasad")==="plat"} startFire={params.get("varme")==="ved"}/>:
    <Page/>}
  </LightingProvider>
}
