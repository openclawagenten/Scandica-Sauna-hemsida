// Endast för statisk rendering. Varje sökbar sida måste ha egen metadata.
import {guides} from "../app/guides"
import {street} from "../app/visit"
import type {routes} from "../app/site"
import {call,cost,cover,gallery,heroPhoto,mail,modelName,models,money,picture,productUrl,type Model} from "../lib/saunas"
import {origin, brand, organizationId} from "../lib/public-site"

const home = origin + "/"
const imageUrl = (file:string) => origin + picture(file)
const organization = {
  "@type":"Organization", "@id":organizationId, name:brand, url:home,
  email:mail, telephone:call.slice(4), areaServed:"SE", logo:origin+"/favicon.svg",
  location:{
    "@type":"Place", name:"Visningsbastu i Ullared", url:home+"#visning",
    address:{"@type":"PostalAddress",streetAddress:street,postalCode:"311 60",addressLocality:"Ullared",addressCountry:"SE"}
  }
}
const website = {
  "@type":"WebSite", "@id":home+"#website", name:brand, url:home,
  inLanguage:"sv-SE", publisher:{"@id":organization["@id"]}
}
type Route = typeof routes[number]
type Entry = {url:string,images:string[]}

// Ta med bilder som visas först efter val i konfiguratorn, utan att skapa
// separata indexerbara sidor för varje kombination av val.
function galleryImages(model:Model){
  const images=new Set<string>()
  for(const metal of [false,true])for(const fire of [false,true]){
    for(const brown of [false,true])for(const night of [true,false]){
      for(const shot of gallery(model,metal,fire,brown,night))images.add(imageUrl(shot.file))
    }
  }
  return [...images]
}

function productDescription(m:Model){
  const prefix = m.id===1 ? "Isolerad utomhusbastu med eget förrum och två meter brett panoramafönster."
    : m.id===2 ? "Panoramabastu med helglasad front, sidoentré och två lavar i al på "+m.area+" m²."
    : "Liten bastukub på "+m.area+" m² för upp till fyra personer, med glasdörr på framsidan."
  return prefix+" Från "+money(cost(m,false))+" med elaggregat. Vedkamin finns som tillval."
}
function content(path:string){
  const model = models.find(m=>productUrl(m.id)===path)
  if(model) {
    const images = galleryImages(model)
    return {model,description:productDescription(model),images,alt:modelName(model.id)+" – "+model.short}
  }
  const guide=Object.values(guides).find(g=>g.path===path)
  if(guide) return {guide,description:guide.intro,images:[imageUrl(guide.image)],alt:guide.alt}
  const descriptions:Record<string,string> = {
    "/":"Jämför tre isolerade utomhusbastur med el eller ved från "+money(Math.min(...models.map(m=>cost(m,false))))+". Se mått, priser och tillval eller besök visningsbastun i Ullared.",
    "/integritet":"Så hanterar Scandica Sauna dina personuppgifter när du begär offert eller köper en bastu. Läs om lagring och hur du utövar dina rättigheter.",
    "/kopvillkor":"Läs Scandica Saunas köpvillkor för utomhusbastu. Här hittar du information om pris, betalning, leverans i Sverige, ångerrätt och reklamation."
  }
  if(!descriptions[path]) throw Error("Saknar sidbeskrivning för "+path)
  const images = path==="/"
    ? [...new Set([
        ...models.flatMap((m,i)=>[origin+heroPhoto(i,true),origin+heroPhoto(i,false),imageUrl(cover(m,false)),imageUrl(cover(m,false,false,false,false))]),
        ...["insida-1","insida-1-ved","portrait-1","ett-vinter"].map(imageUrl)
      ])]
    : [imageUrl("ett-plat")]
  return {description:descriptions[path],images,alt:"Scandica Bastu 1 med förrum vid en insjö i skymning"}
}

function schema(route:Route, data:ReturnType<typeof content>, url:string){
  const {model,guide,description,images}=data
  const listing=url+"#modeller"
  const primary=model?url+"#product":guide?url+"#article":route.path==="/"?listing:undefined
  const page={
    "@type":route.path==="/"?"CollectionPage":"WebPage", "@id":url+"#webpage", url,
    name:route.title, description, inLanguage:"sv-SE", isPartOf:{"@id":website["@id"]},
    mainEntity:primary?{"@id":primary}:undefined,
    primaryImageOfPage:primary?{"@type":"ImageObject",url:images[0]}:undefined,
    breadcrumb:(model||guide)?{"@id":url+"#breadcrumb"}:undefined
  }
  const graph:object[]=[organization,website,page]
  if(route.path==="/")graph.push({
    "@type":"ItemList", "@id":listing, name:"Våra bastumodeller",
    itemListElement:models.map((m,i)=>({
      "@type":"ListItem",position:i+1,name:modelName(m.id),url:origin+productUrl(m.id)
    }))
  })
  if(model||guide)graph.push({
    "@type":"BreadcrumbList", "@id":url+"#breadcrumb",
    itemListElement:[
      {"@type":"ListItem",position:1,name:"Hem",item:home},
      {"@type":"ListItem",position:2,name:model?modelName(model.id):route.title,item:url}
    ]
  })
  if(guide)graph.push({
    "@type":"Article", "@id":primary, headline:guide.title, description, image:images,
    url, inLanguage:"sv-SE", mainEntityOfPage:{"@id":page["@id"]},
    author:{"@id":organization["@id"]}, publisher:{"@id":organization["@id"]}
  })
  return JSON.stringify({"@context":"https://schema.org","@graph":graph}).replaceAll("<","\\u003c")
}

const escape=(value:string)=>value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")
export function metadata(route:Route):{head:string,entry?:Entry}{
  if(route.hidden) return {head:`<title>${escape(route.title)} | ${brand}</title>
<meta name="robots" content="noindex,nofollow">`}
  const data=content(route.path)
  const {description,images,alt,model,guide}=data
  const title=route.title+(route.path==="/"||model?"":" | "+brand)
  const url=origin+route.path
  return {entry:{url,images:route.path==="/"||guide||model?images:[]},head:`<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${escape(url)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:locale" content="sv_SE">
<meta property="og:site_name" content="${brand}">
<meta property="og:type" content="${guide?"article":model?"product":"website"}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${escape(url)}">
<meta property="og:image" content="${escape(images[0])}">
<meta property="og:image:alt" content="${escape(alt)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${schema(route,data,url)}</script>`}
}

export const robots=`User-agent: *
Disallow: /api/

Sitemap: ${origin}/sitemap.xml
`
export function sitemap(entries:Entry[]){
  const rows=entries.map(({url,images})=>{
    const photos=images.map(src=>"    <image:image><image:loc>"+escape(src)+"</image:loc></image:image>")
    return ["  <url>","    <loc>"+escape(url)+"</loc>",...photos,"  </url>"].join("\n")
  })
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${rows.join("\n")}
</urlset>
`
}
