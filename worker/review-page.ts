import original from "../forms/recension.html"
import {receiptScript} from "./review-receipt"

const page=original.replace("</body>",()=>"<script>"+receiptScript+"</script></body>")

async function scriptHash(script:string){
  const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(script))
  return "'sha256-"+btoa(String.fromCharCode(...new Uint8Array(hash)))+"'"
}

export async function reviewPage(method:string){
  const scripts=await Promise.all([...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match=>scriptHash(match[1])))
  const headers={
    "Content-Type":"text/html; charset=utf-8",
    "Cache-Control":"no-store",
    "Referrer-Policy":"no-referrer",
    "X-Content-Type-Options":"nosniff",
    "X-Frame-Options":"DENY",
    "Cross-Origin-Opener-Policy":"same-origin",
    "X-Robots-Tag":"noindex, nofollow",
    "Permissions-Policy":"camera=(), microphone=(), geolocation=()",
    "Content-Security-Policy":[
      "sandbox allow-scripts allow-same-origin",
      "default-src 'none'", "base-uri 'none'", "frame-ancestors 'none'", "form-action 'none'",
      "script-src https://cdn.tailwindcss.com "+scripts.join(" "),
      "style-src 'unsafe-inline' https://fonts.googleapis.com",
      "font-src https://fonts.gstatic.com", "img-src data:", "connect-src 'self'"
    ].join("; ")
  }
  return new Response(method==="HEAD"?null:page,{headers})
}
