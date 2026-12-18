import {POST} from "../app/api/butik/route"
import {privatePage} from "../lib/shop-http"

export default {
  async fetch(request:Request,env:Cloudflare.Env) {
    const {pathname}=new URL(request.url)
    if(pathname==="/api/butik"){
      return privatePage(request,await POST(request))
    }
    if(pathname.startsWith("/api/")){
      return Response.json({error:"Sidans adress är fel."},{status:404,headers:{"Cache-Control":"no-store"}})
    }
    return env.ASSETS.fetch(request)
  }
} satisfies ExportedHandler<Cloudflare.Env>
