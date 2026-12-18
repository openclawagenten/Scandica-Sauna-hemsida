import {purchaseInfo} from "@/lib/shop"
export function Terms(){
 return <div className="terms">{purchaseInfo.map(([heading,body])=><section key={heading}><h3>{heading}</h3><p className="pre">{body}</p></section>)}<a className="text-link" href="/angra">Ångra köp</a></div>
}
