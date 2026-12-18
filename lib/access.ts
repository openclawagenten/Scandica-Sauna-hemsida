import {env} from "cloudflare:workers"

const name="__Host-scandica_seller"
const lifetime=8*60*60
const hexKey=/^[0-9a-f]{64}$/i
const encode=(value:string)=>new TextEncoder().encode(value)
const bytes=(hex:string)=>Uint8Array.from(hex.match(/../g)!,pair=>parseInt(pair,16))
const hex=(data:ArrayBuffer)=>Array.from(new Uint8Array(data),v=>v.toString(16).padStart(2,"0")).join("")
const cookie=(token:string,ttl:number)=>
 `${name}=${token}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${ttl}`
const signingKey=(secret:string)=>crypto.subtle.importKey("raw",bytes(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"])

function isConfigured(){
 return hexKey.test(env.SAUNA_ADMIN_KEY??"")
}

export async function login(candidate:string){
 if(!isConfigured()||!hexKey.test(candidate))return null
 const key=await signingKey(env.SAUNA_ADMIN_KEY!)
 // Compare via Web Crypto; only the time-limited, independently signed session leaves the server.
 const challenge=encode("scandica-login-v1")
 const proof=await crypto.subtle.sign("HMAC",await signingKey(candidate),challenge)
 if(!await crypto.subtle.verify("HMAC",key,proof,challenge))return null
 const expires=Math.floor(Date.now()/1000)+lifetime
 const payload=`v1.${expires}.${crypto.randomUUID()}`
 const mac=await crypto.subtle.sign("HMAC",key,encode(payload))
 return cookie(payload+"."+hex(mac),lifetime)
}

export function logout(){return cookie("",0)}

export async function isOwner(header:string|null){
 if(!isConfigured()||!header)return false
 const candidates=header.split(";").map(part=>part.trim()).filter(part=>part.startsWith(name+"="))
 if(candidates.length!==1)return false
 const token=candidates[0].slice(name.length+1)
 const match=/^(v1\.(\d{10})\.[0-9a-f-]{36})\.([0-9a-f]{64})$/.exec(token)
 if(!match)return false
 const [,payload,expires,mac]=match
 const remaining=Number(expires)-Math.floor(Date.now()/1000)
 if(remaining<=0||remaining>lifetime)return false
 return crypto.subtle.verify("HMAC",await signingKey(env.SAUNA_ADMIN_KEY!),bytes(mac),encode(payload))
}
