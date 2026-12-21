import {origin} from "../lib/public-site"
import {localDate} from "../lib/shop"

// Only fixed categories are accepted. No visitor IDs, URLs or form payloads.
const eventPath=/^\/api\/statistik\/(hem|bastu[123]|guide|ovrigt)\/(profil|boende|social|ovrigt)\/(visning|aktiv|telefon|karta|offert)$/
const empty=(status:number)=>new Response(null,{status,headers:{"Cache-Control":"no-store"}})

export async function registerEvent(req:Request,url:URL,env:Cloudflare.Env){
  const match=eventPath.exec(url.pathname)
  if(url.origin!==origin||url.search||!match)return empty(404)
  if(req.method!=="POST")return empty(405)
  const site=req.headers.get("Sec-Fetch-Site")
  const sender=req.headers.get("Origin")
  // The no-referrer policy can cause browsers to send a null Origin.
  if((site&&site!=="same-origin")||
    (sender!==origin&&!(site==="same-origin"&&(!sender||sender==="null")))||
    req.headers.get("X-Scandica-Stats")!=="1"||(req.body!==null&&req.headers.get("Content-Length")!=="0"))return empty(403)
  try{
    if(env.STAT_LIMIT&&!(await env.STAT_LIMIT.limit({key:"stats"})).success)return empty(429)
    const day=localDate()
    // Reserve capacity for the shop on the free D1 plan, even on a traffic spike.
    const result=await env.DB.prepare(`
      INSERT INTO besoksstatistik(dag,sida,kalla,handelse)
      SELECT ?,?,?,? WHERE (SELECT COALESCE(SUM(antal),0) FROM besoksstatistik WHERE dag=?) < 20000
      ON CONFLICT(dag,sida,kalla,handelse) DO UPDATE SET antal=antal+1
    `).bind(day,match[1],match[2],match[3],day).run()
    return empty(result.meta.changes?204:429)
  }catch{return empty(503)}
}

export async function getReport(db:D1Database,days:1|7|30){
  const now=Date.now(), through=localDate(now)
  const start=Date.parse(through+"T00:00:00Z")-(days-1)*86400000
  const from=new Date(start).toISOString().slice(0,10)
  // Swedish midnight is 22:00 or 23:00 UTC on the preceding day, even on DST change days.
  const midnight=start-(localDate(start-7200000)===from?7200000:3600000)
  const [events,requests]=await db.batch([
    db.prepare(`SELECT sida AS page,kalla AS source,handelse AS event,SUM(antal) AS n
      FROM besoksstatistik WHERE dag BETWEEN ? AND ? GROUP BY sida,kalla,handelse`).bind(from,through),
    db.prepare(`SELECT modell AS model,COUNT(*) AS n FROM forfragningar
      WHERE skapad BETWEEN ? AND ? GROUP BY modell`).bind(midnight,now)
  ])
  return {days,from,through,rows:events.results,leads:requests.results}
}
