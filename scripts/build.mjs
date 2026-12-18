import {build} from "esbuild"
import {cpSync, mkdirSync, rmSync, writeFileSync} from "node:fs"
import {basename,dirname} from "node:path"

mkdirSync("work",{recursive:true})
rmSync("dist",{recursive:true,force:true})
cpSync("public","dist",{recursive:true,filter:path=>!basename(path).startsWith(".")})
const shared={bundle:true,jsx:"automatic",define:{"process.env.NODE_ENV":'"production"'},logLevel:"warning",legalComments:"none",charset:"utf8"}
const {metafile}=await build({
  ...shared,entryPoints:["app/client.tsx"],entryNames:"assets/app-[hash]",outdir:"dist",metafile:true,
  minify:true,format:"esm",target:["safari16","chrome110","firefox115"],external:["/typsnitt/*","/bilder/*"]
})
const asset=ext=>{
  const file=Object.keys(metafile.outputs).find(name=>name.endsWith(ext))
  if (!file?.startsWith("dist/")) throw Error("Saknar resurs "+ext)
  return file.slice(4)
}
await build({
  ...shared,stdin:{contents:'import {Site,routes} from "./app/site";import {renderToString} from "react-dom/server";export {routes};export const render=path=>renderToString(<Site path={path}/>);',loader:"tsx",resolveDir:process.cwd()},
  platform:"node",format:"cjs",outfile:"work/prerender.cjs",loader:{".css":"empty"}
})
const {default:{routes,render}}=await import("../work/prerender.cjs")
const escape=value=>value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")
for(const {path,title,hidden} of routes){
  const file="dist"+(path==="/"?"/index":path)+".html"
  mkdirSync(dirname(file),{recursive:true})
  const html=`<!doctype html>
<html lang="sv"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}${path==="/"?"":" | Scandica Sauna"}</title>
${hidden?'<meta name="robots" content="noindex,nofollow">':'<meta name="description" content="Utforska tre modeller av utomhusbastu med lavar i al. Välj fasad, färg, el eller ved och begär en personlig offert från Scandica Sauna.">'}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${asset(".css")}">
<script type="module" src="${asset(".js")}"></script>
</head><body><div id="site" data-path="${path}">${render(path)}</div></body></html>`
  writeFileSync(file,html)
}
console.log("Byggde "+routes.length+" sidor i dist.")
