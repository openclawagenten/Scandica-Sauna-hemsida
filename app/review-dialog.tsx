"use client"
import {useEffect,useRef,useState,type FormEvent} from "react"
import {ArrowRight,ArrowUpRight,Check,Copy,Star} from "lucide-react"
import {localDate,send} from "@/lib/shop"
import {Modal} from "./common"

const trustpilot="https://se.trustpilot.com/evaluate/scandicasauna.se"
const colors=["","#bc422d","#c55c1b","#c08a12","#688438","#267852"]

function Rating({value,onChange}:{value:number,onChange:(n:number)=>void}){
  const [hover,setHover]=useState(0)
  const score=hover||value
  return <fieldset className="review-rating">
    <legend className="review-status">Ditt betyg</legend>
    <div onPointerLeave={()=>setHover(0)}>
      {[1,2,3,4,5].map(n=><label key={n}
        onPointerEnter={e=>{if(e.pointerType==="mouse")setHover(n)}}>
        <input type="radio" name="rating" value={n} required checked={value===n}
          aria-label={n+" av 5 stjärnor"} onChange={()=>{onChange(n);setHover(0)}}/>
        <span style={{backgroundColor:n<=score?colors[score]:undefined}}><Star size={26} fill="currentColor" aria-hidden="true"/></span>
      </label>)}
    </div>
    <output>{score?score+" av 5 stjärnor":"Välj ditt betyg"}</output>
  </fieldset>
}

export function ReviewDialog({close}:{close:()=>void}){
  const [rating,setRating]=useState(0)
  const [step,setStep]=useState<"rate"|"write"|"sent">("rate")
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState("")
  const [comment,setComment]=useState("")
  const [copied,setCopied]=useState("")
  const title=useRef<HTMLHeadingElement>(null)
  const key=useRef("")
  useEffect(()=>{
    if(step==="rate")return
    title.current?.closest("dialog")?.scrollTo(0,0)
    title.current?.focus({preventScroll:true})
  },[step])

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(busy||!rating)return
    if(step==="rate"){setStep("write");return}
    const data=new FormData(event.currentTarget)
    setBusy(true)
    setError("")
    try{
      key.current ||= crypto.randomUUID()
      const result=await send({action:"review",key:key.current,rating,comment,headline:data.get("headline"),
        experienceDate:data.get("experienceDate"),website:data.get("website"),genuine:data.has("genuine")})
      if(result.id!==key.current)throw Error()
      setStep("sent")
    }catch(err){
      setError(err instanceof Error&&/^(För många försök|Din tidigare recension)/.test(err.message)?err.message:
        "Vi kunde inte bekräfta att recensionen sparades. Din text finns kvar här. Försök igen.")
    }finally{setBusy(false)}
  }
  async function copy(){
    try{await navigator.clipboard.writeText(comment.trim());setCopied("Texten är kopierad.")}
    catch{setCopied("Markera texten och kopiera den själv.")}
  }

  return <Modal label="Skriv en recension" style="review-dialog" close={close} dismissOnBackdrop={step!=="write"}>
    <div className="review-brand"><img src="/favicon.svg" width="38" height="38" alt=""/>Scandica Sauna</div>
    <h2 tabIndex={-1} ref={title}>{step==="rate"?"Hur var din upplevelse?":step==="write"?"Berätta gärna mer":"Tack för din recension!"}</h2>
    {step==="sent"?<div className="review-sent">
      <p>Vi har tagit emot din recension. Bara vi på Scandica Sauna kan läsa den.</p>
      {comment.trim()&&<>
        <blockquote className="pre">{comment.trim()}</blockquote>
        <button type="button" className="text-link" onClick={copy}><Copy size={16}/>Kopiera din text</button>
        <p role="status">{copied}</p>
      </>}
      <p>Vill du dela din upplevelse med andra? Du kan själv publicera ett omdöme på Trustpilot.</p>
    </div>:<form className="shopform" onSubmit={submit}>
      <fieldset disabled={busy} className="review-inputs">
        <Rating value={rating} onChange={setRating}/>
        {step==="rate"?<>
          <p>Alla omdömen är välkomna. Ditt svar går direkt till oss och visas inte offentligt.</p>
          <button type="submit" className="pill dark" disabled={!rating}>Gå vidare <ArrowRight size={18}/></button>
        </>:<>
          <label>Din upplevelse (valfritt)
            <textarea name="comment" rows={3} maxLength={2500} value={comment} onChange={e=>setComment(e.target.value)}
              placeholder="Hur var det att beställa, ta emot eller använda bastun?"/>
          </label>
          <label>Rubrik (valfritt)<input type="text" name="headline" maxLength={120} placeholder="Sammanfatta med några ord"/></label>
          <label>Datum för upplevelsen (valfritt)<input type="date" name="experienceDate" max={localDate()}/></label>
          <input className="fieldguard" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true"/>
          <label className="check-field"><input type="checkbox" name="genuine" required/>
            Jag delar min egen upplevelse och har inte fått något i utbyte mot min recension.
          </label>
          <small>Ditt svar är privat. Undvik personuppgifter. <a href="/integritet" target="_blank" rel="noopener noreferrer" className="text-link">Så hanterar vi dina uppgifter</a></small>
          {error&&<p role="alert" className="error">{error}</p>}
          <button type="submit" className="pill dark">{busy?"Skickar …":"Skicka till Scandica Sauna"} {!busy&&<Check size={18}/>}</button>
        </>}
      </fieldset>
    </form>}
    <div className="review-public">
      <a href={trustpilot} target="_blank" rel="noopener noreferrer" className="text-link">
        Skriv ett omdöme på Trustpilot <ArrowUpRight size={17} aria-hidden="true"/>
      </a>
    </div>
  </Modal>
}
