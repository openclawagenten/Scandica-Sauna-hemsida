import {POST} from "../app/api/butik/route"
import {privatePage} from "../lib/shop-http"
import {domain as site} from "../lib/public-site"
import {registerEvent} from "./metrics"
import {reviewPage} from "./review-page"

const aliases = new Set(["www."+site,"scandica-sauna.boendeiullared.workers.dev"])
const privatePaths = new Set(["/administration","/offert","/angra"])

export default {
  async fetch(request:Request,env:Cloudflare.Env) {
    const url=new URL(request.url)
    const {pathname}=url
    if(pathname.startsWith("/api/statistik/"))return registerEvent(request,url,env)
    if(pathname==="/api/butik"){
      return privatePage(request,await POST(request))
    }
    if(pathname.startsWith("/api/")){
      return Response.json({error:"Sidans adress är fel."},{status:404,headers:{"Cache-Control":"no-store"}})
    }
    if(request.method!=="GET"&&request.method!=="HEAD")return env.ASSETS.fetch(request)

    if(pathname==="/skriv-recension")return reviewPage(request.method)

    // Låt Assets avgöra om sidan finns. En okänd sökväg ska förbli ett 404-svar.
    const asset=await env.ASSETS.fetch(request)
    const location=asset.status===307?asset.headers.get("Location"):null
    if(location){
      const target=new URL(location,url)
      if(target.origin!==url.origin)return new Response(null,{status:404})
      // /index/ och /index/index.html ger annars två omdirigeringar.
      url.pathname=target.pathname==="/index"?"/":target.pathname
    }

    // Samla värd, protokoll och sökväg i ett steg. Behåll hela originalfrågan
    // och låt säljarsessioner och personliga offertlänkar stanna på sin värd.
    const internal=privatePaths.has(url.pathname)
    const canonicalHost=!internal&&(aliases.has(url.hostname)||(url.hostname===site&&url.protocol==="http:"))
    if(canonicalHost){
      url.protocol="https:"
      url.host=site
      url.port=""
    }
    if(location||canonicalHost){
      const redirect=new Response(null,{status:301,headers:{Location:url.href,"Referrer-Policy":"no-referrer"}})
      return internal?privatePage(new Request(url.href),redirect):redirect
    }
    if(pathname==="/404"&&asset.ok)return new Response(asset.body,{status:404,headers:asset.headers})
    return asset
  }
} satisfies ExportedHandler<Cloudflare.Env>
