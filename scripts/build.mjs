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
  ...shared,stdin:{contents:'import {Site,routes} from "./app/site";import {renderToString} from "react-dom/server";export {routes};export {metadata,robots,sitemap} from "./scripts/seo";export const render=path=>renderToString(<Site path={path}/>);',loader:"tsx",resolveDir:process.cwd()},
  platform:"node",format:"cjs",outfile:"work/prerender.cjs",loader:{".css":"empty"}
})
const {default:{routes,render,metadata,robots,sitemap}}=await import("../work/prerender.cjs")
const entries=[]
for(const route of routes){
  const {path}=route
  const {head,entry}=metadata(route)
  if(entry)entries.push(entry)
  const file="dist"+(path==="/"?"/index":path)+".html"
  mkdirSync(dirname(file),{recursive:true})
  const html=`<!doctype html>
<html lang="sv"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${head}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/typsnitt/DMSans_400Regular.woff" as="font" type="font/woff" crossorigin>
<link rel="preload" href="/typsnitt/CormorantGaramond_400Regular.woff" as="font" type="font/woff" crossorigin>
<link rel="stylesheet" href="${asset(".css")}">
<script type="module" src="${asset(".js")}"></script>
</head><body><div id="site" data-path="${path}">${render(path)}</div></body></html>`
  writeFileSync(file,html)
}
writeFileSync("dist/robots.txt",robots)
writeFileSync("dist/sitemap.xml",sitemap(entries))
console.log("Byggde "+routes.length+" sidor i dist.")
