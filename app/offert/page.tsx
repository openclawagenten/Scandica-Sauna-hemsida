import Order from "./order"
import {Header,Footer} from "@/app/common"
export const metadata={title:"Din personliga offert",robots:{index:false,follow:false}}
export default function Page(){return <><Header/><main id="innehall" className="narrow section"><Order/></main><Footer/></>}
