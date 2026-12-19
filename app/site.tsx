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
import {models,modelName} from "../lib/saunas"

const pages=[
  {path:"/",title:"Scandica Sauna – Utomhusbastu med el eller ved",page:Home},
  {path:"/administration",title:"Säljarpanel",page:Administration,private:true},
  {path:"/angra",title:"Ångra köp",page:Withdrawal,private:true},
  {path:"/offert",title:"Din personliga offert",page:Quote,private:true},
  {path:"/integritet",title:"Personuppgifter",page:Privacy},
  {path:"/kopvillkor",title:"Köpvillkor och leverans",page:Terms},
  {path:"/404",title:"Sidan finns inte",page:Missing,private:true}
]
const productPath=(id:number)=>"/bastu/scandica-sauna-"+id
export const routes=[
  ...pages.map(({path,title,private:hidden})=>({path,title,hidden})),
  ...models.map(m=>({path:productPath(m.id),title:modelName(m.id)+" – "+m.heading,hidden:false}))
]

export function Site({path,search=""}:{path:string,search?:string}){
  const Page=pages.find(item=>item.path===path)?.page??Missing
  const m=models.find(model=>productPath(model.id)===path)
  const params=new URLSearchParams(search)
  return <LightingProvider>{m?
    <Product m={m} startBrown={params.get("farg")==="brun"} startMetal={params.get("fasad")==="plat"} startFire={params.get("varme")==="ved"}/>:
    <Page/>}
  </LightingProvider>
}
