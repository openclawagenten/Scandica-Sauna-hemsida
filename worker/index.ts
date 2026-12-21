import {POST} from "../app/api/butik/route"
import {privatePage} from "../lib/shop-http"
import {domain as site} from "../lib/public-site"

const aliases = new Set(["www."+site,"scandica-sauna.boendeiullared.workers.dev"])

export default {
  async fetch(request:Request,env:Cloudflare.Env) {
    const url=new URL(request.url)
    const {pathname}=url
    if(pathname==="/api/butik"){
      return privatePage(request,await POST(request))
    }
    if(pathname.startsWith("/api/")){
      return Response.json({error:"Sidans adress är fel."},{status:404,headers:{"Cache-Control":"no-store"}})
    }
    // Behåll färg, fasad, värmekälla och kampanjparametrar på den publika adressen.
    if((request.method==="GET"||request.method==="HEAD") &&
        (aliases.has(url.hostname)||(url.hostname===site&&url.protocol==="http:"))){
      url.protocol="https:"
      url.host=site
      url.port=""
      return Response.redirect(url.href,301)
    }
    return env.ASSETS.fetch(request)
  }
} satisfies ExportedHandler<Cloudflare.Env>
