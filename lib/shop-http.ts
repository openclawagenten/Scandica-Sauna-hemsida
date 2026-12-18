// Endast butikens JSON-API tar emot formulär. Sidan har inga Server Actions.
export function checkWrite(request:Request){
 const reject=(error:string,status:number)=>Response.json({error},{status,headers:{
  "Cache-Control":"no-store, private","X-Content-Type-Options":"nosniff"
 }})
 const {pathname,origin}=new URL(request.url)
 if(request.method!=="POST"||pathname!=="/api/butik")return reject("Ogiltig metod.",405)
 const h=request.headers, site=h.get("sec-fetch-site"), source=h.get("origin")
 if((site&&site!=="same-origin"&&site!=="none")||(!site&&source&&source!==origin)||
   h.has("next-action")||h.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")
  return reject("Ogiltigt anrop.",403)
 if(Number(h.get("content-length"))>maxBytes)return reject("För långt meddelande.",413)
}
const maxBytes=24000
export async function readInput(request:Request){
 const reader=request.body?.getReader()
 if(!reader)return null
 const decoder=new TextDecoder("utf-8",{fatal:true})
 let size=0,body=""
 try{
  for(;;){
   const {value,done}=await reader.read()
   if(done)break
   size+=value.byteLength
   if(size>maxBytes){
    void reader.cancel().catch(()=>{})
    return Response.json({error:"För långt meddelande."},{status:413,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}})
   }
   body+=decoder.decode(value,{stream:true})
  }
  return JSON.parse(body+decoder.decode()) as unknown
 }catch{return null}
 finally{reader.releaseLock()}
}

export function privatePage(request:Request,response:Response){
 const path=new URL(request.url).pathname
 if(!/^\/(administration|offert|angra|api\/butik)(?:[/.]|$)/.test(path))return response
 const result=new Response(response.body,response)
 result.headers.set("Cache-Control","private, no-store")
 result.headers.set("Referrer-Policy","no-referrer")
 result.headers.set("X-Content-Type-Options","nosniff")
 result.headers.set("X-Robots-Tag","noindex, nofollow")
 if(result.headers.get("content-type")?.includes("text/html")){
  result.headers.append("Content-Security-Policy","frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'")
 }
 return result
}
