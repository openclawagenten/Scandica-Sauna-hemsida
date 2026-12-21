// Kontrollera publicerade HTML-filer, utan att starta JavaScript eller anropa Google.
import assert from "node:assert/strict"
import {readFileSync, statSync} from "node:fs"

const origin = "https://scandicasauna.se"
const products = [1, 2, 3].map(id => "/bastu/scandica-sauna-" + id)
const guides = ["/bastuguide/bastukub", "/bastuguide/vedeldad-bastu-eller-el", "/bastuguide/pris-utomhusbastu",
  "/bastuguide/bastustuga-med-eller-utan-forrum", "/bastuguide/leverans-utomhusbastu"]
const pages = ["/", ...products, ...guides, "/integritet", "/kopvillkor"]
const excluded = ["/administration", "/angra", "/offert", "/404"]
const read = path => readFileSync("dist" + path, "utf8")
const titles = new Set(), descriptions = new Set()
let copy = ""

function image(src) {
  const url = new URL(src)
  assert.equal(url.origin, origin)
  assert.ok(statSync("dist" + decodeURIComponent(url.pathname)).isFile(), src)
}

const xml = read("/sitemap.xml")
assert.match(xml, /xmlns:image=["']http:\/\/www.google.com\/schemas\/sitemap-image\/1.1["']/)
const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => m[1])
const links = entries.map(entry => entry.match(/<loc>\s*([^<]+?)\s*<\/loc>/)?.[1])
assert.deepEqual([...links].sort(), pages.map(path => origin + path).sort())
const robots = read("/robots.txt")
assert.equal(robots.match(/^sitemap:\s*(\S+)/im)?.[1], origin + "/sitemap.xml")

for (const path of [...pages, ...excluded]) {
  const html = read((path === "/" ? "/index" : path) + ".html")
  const head = html.split("</head>")[0]
  const tags = head.match(/<(?:meta|link)\s[^>]+>/gi) ?? []
  const meta = name => tags.find(tag => tag.includes('name="' + name + '"') ||
    tag.includes('property="' + name + '"'))?.match(/content="([^"]*)"/)?.[1] ?? ""
  if (excluded.includes(path)) {
    assert.match(meta("robots"), /\bnoindex\b/i, path)
    continue
  }
  assert.doesNotMatch(meta("robots"), /\b(noindex|none)\b/i, path)
  const canonical = tags.filter(tag => tag.includes('rel="canonical"'))
  assert.equal(canonical.length, 1, path)
  assert.equal(canonical[0].match(/href="([^"]+)"/)?.[1], origin + path)
  const title = head.match(/<title>([^<]+)<\/title>/)?.[1].trim()
  const description = meta("description").trim()
  assert.ok(title && !titles.has(title), "Titel saknas eller återanvänds på " + path)
  assert.ok(description && !descriptions.has(description), "Beskrivning saknas eller återanvänds på " + path)
  titles.add(title)
  descriptions.add(description)
  image(meta("og:image"))
  const body = html.split("</head>")[1].replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
  copy += " " + body.replace(/<[^>]+>/g, " ")
  const graph = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .flatMap(m => JSON.parse(m[1])["@graph"] ?? [])
  const entity = type => graph.find(node => [node["@type"]].flat().includes(type))
  const entry = entries[links.indexOf(origin + path)]
  const photos = [...entry.matchAll(/<image:loc>\s*([^<]+?)\s*<\/image:loc>/g)].map(m=>m[1])
  assert.equal(photos.length,new Set(photos).size,"Dubbla bilder på "+path)
  photos.forEach(image)
  if (path === "/" || guides.includes(path) || products.includes(path)) {
    assert.equal(photos[0],meta("og:image"),path)
    assert.equal((entity("WebPage")??entity("CollectionPage")).primaryImageOfPage.url,photos[0],path)
  }
  if (guides.includes(path)) {
    assert.ok(entity("Article") && entity("BreadcrumbList"),path)
    assert.ok(["/index", ...products].some(p=>read(p+".html").includes('href="'+path+'"')),path)
  }
  if (path === "/") {
    assert.ok(entity("WebSite") && entity("Organization"), path)
    image(entity("Organization").logo)
    for (const file of ["ett-plat","tva-plat-kvall","tre-plat-kvall","ett-plat-dag","tva-plat-dag","tre-plat-dag"]) {
      assert.ok(photos.includes(origin+"/bilder/"+file+".webp"),file)
    }
  }
  if (products.includes(path)) {
    for(const light of ["-dag.webp","-kvall.webp"]) {
      assert.ok(photos.filter(src=>src.endsWith(light)).length>=8,"Saknar produktbilder för "+path+" "+light)
    }
    assert.ok(entity("BreadcrumbList"), path)
    const product = entity("Product")
    assert.ok(product?.name && body.includes(product.name), path)
    const offer = product.offers
    assert.equal(offer["@type"], "Offer", path)
    assert.equal(offer.priceCurrency, "SEK", path)
    const price = body.match(/class="selection-price"[\s\S]*?<strong>([\d\s]+)\s*kr<\/strong>/)?.[1]
    assert.ok(price, "Hittar inget aktuellt pris på " + path)
    assert.equal(Number(offer.price), Number(price.replace(/\s/g, "")), path)
  }
}
for (const term of [/\bbastukub\b/i, /\bbastu\s+cube\b/i, /\bsauna\s+cube\b/i]) {
  assert.ok(term.test(copy), "Saknar i sidtexten " + term)
}
console.log("OK – webbplatskarta, robots, sidtitlar, bilder, produktdata och priser.")
