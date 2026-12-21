import {createRoot,hydrateRoot} from "react-dom/client"
import {Site} from "./site"
import {measure} from "./measurement"

const root=document.getElementById("site")!
const path=root.dataset.path!
const content=<Site path={path} search={window.location.search}/>
// A direct link can override the standard finish and heater in the static page.
if(path.startsWith("/bastu/")&&/[?&](fasad|farg|varme)=/.test(window.location.search)){
  createRoot(root).render(content)
}else{
  hydrateRoot(root,content)
}
measure(path)
