export const doubleOutlet = {
 id:"outlet", name:"Dubbelt eluttag",
 note:"Plats för två stickproppar", price:1700, unit:"st"
}
export const options = [
 {id:"stones", name:"Bastustenar", note:"80 kg", price:1500},
 {id:"lamp", name:"Lampa under bastulaven", price:850},
 {id:"led", name:"LED-belysning under bastulaven", note:"Fjärrkontroll ingår", price:1500},
 {id:"outdoor", name:"Utomhusbelysning", price:850, unit:"ljuspunkt"},
 doubleOutlet,
 {id:"oval", name:"Ovala nackstöd", price:500, unit:"st"},
 {id:"straight", name:"Raka nackstöd", price:370, unit:"st"},
 {id:"bucket", name:"Bastuhink och skopa", price:550},
 {id:"speaker", name:"Bluetooth-högtalare", price:3500},
 {id:"glass", name:"Grafittonat glas", note:"Inklusive glasdörr", price:3000}
]
export type Counts = Record<string,number>
export type Configuration = {
 brown:boolean
 // Ingår i det sparade bastupriset. Äldre vedofferter hanterade kaminen som tillval.
 woodSurcharge?:number
 items:{label:string, qty:number, price:number}[]
}
export function validCounts(counts:Counts){
 return Object.entries(counts).every(([key,count])=>{
   const option=options.find(item=>item.id===key)
   return option&&Number.isInteger(count)&&count>=0&&count<=(option.unit?99:1)
 })
}
export function configuration(brown:boolean,counts:Counts):Configuration {
 const items=options.filter(o=>counts[o.id]>0).map(o=>({
   label:o.name+(o.note?" ("+o.note.toLowerCase()+")":""),
   qty:counts[o.id],price:o.price
 }))
 return {brown,items}
}
export const extrasTotal=(config?:Configuration|null)=>config?.items.reduce((sum,o)=>sum+o.price*o.qty,0)??0
export function selectedOptions(config?:Configuration|null){
 return config?.items.map(o=>(o.qty>1?o.qty+" × ":"")+o.label).join("\n")??""
}
