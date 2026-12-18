"use client"
import {useEffect, useState} from "react"
import useEmblaCarousel from "embla-carousel-react"
import {Pause, Play, Star} from "lucide-react"
import {reviews} from "@/lib/reviews"
import {Controls} from "./common"
import "./reviews.css"

const reduceMotion = "(prefers-reduced-motion: reduce)"
const pixelsPerSecond = 16
const number = (n: number) => String(n).padStart(2, "0")

export function Reviews() {
  const [viewport, carousel] = useEmblaCarousel({
    align: "start", loop: true, duration: 34,
    breakpoints: {[reduceMotion]: {duration: 0}}
  })
  const [current, select] = useState(0)
  const [playing, play] = useState(false)
  const [visible, show] = useState(false)
  const [hovering, hover] = useState(false)

  useEffect(() => {
    const preference = window.matchMedia(reduceMotion)
    const update = () => play(!preference.matches)
    update()
    preference.addEventListener("change", update)
    return () => preference.removeEventListener("change", update)
  }, [])

  useEffect(() => {
    if (!carousel) return
    const update = () => select(carousel.selectedScrollSnap())
    carousel.on("select", update).on("reInit", update)
    const observer = new IntersectionObserver(([entry]) => show(entry.isIntersecting))
    observer.observe(carousel.rootNode())
    return () => {
      carousel.off("select", update).off("reInit", update)
      observer.disconnect()
    }
  }, [carousel])

  useEffect(() => {
    if (!carousel || !playing || !visible || hovering) return
    let previous = performance.now()
    const reset = () => { previous = performance.now() }
    document.addEventListener("visibilitychange", reset)
    let frame: number
    const advance = (now: number) => {
      // Move by elapsed time, without catching up after a background tab resumes.
      const elapsed = Math.max(0, now - previous)
      previous = now
      const engine = carousel.internalEngine()
      // Let Embla finish a swipe or button transition before advancing the track.
      if (!engine.dragHandler.pointerDown() && engine.scrollBody.settled()) {
        engine.scrollBody.useDuration(0)
        engine.scrollTo.distance(-pixelsPerSecond * elapsed / 1000, false)
      }
      frame = requestAnimationFrame(advance)
    }
    frame = requestAnimationFrame(advance)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener("visibilitychange", reset)
    }
  }, [carousel, playing, visible, hovering])

  function step(direction: number) {
    if (direction > 0) carousel?.scrollNext()
    else carousel?.scrollPrev()
  }
  function toggle() {
    if (playing && window.matchMedia("(hover: none), (max-width: 730px)").matches) carousel?.scrollTo(current)
    play(!playing)
  }
  const action = playing ? "Pausa automatisk bläddring" : "Starta automatisk bläddring"
  return <section id="recensioner" className="reviews limit" aria-labelledby="review-title" aria-roledescription="karusell"
    onFocus={e => { if (e.target.matches(":focus-visible")) play(false) }}
    onKeyDown={e => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
      e.preventDefault()
      step(e.key === "ArrowRight" ? 1 : -1)
    }}>
    <div className="review-head">
      <div>
        <p className="kicker">{reviews.length} recensioner · 5,0 av 5</p>
        <h2 id="review-title">Våra kunder <em>berättar.</em></h2>
      </div>
      <div className="review-actions">
        <div className="progress" aria-hidden="true">
          {number(current + 1)}<i><b style={{width: (current + 1) * 100 / reviews.length + "%"}}/></i><span>{number(reviews.length)}</span>
        </div>
        <button type="button" className="round" onClick={toggle} aria-label={action} title={action}>
          {playing ? <Pause fill="currentColor"/> : <Play fill="currentColor"/>}
        </button>
        <Controls step={step} label="recension"/>
      </div>
    </div>
    <div className="review-window" ref={viewport}
      onPointerEnter={e => { if (e.pointerType === "mouse") hover(true) }} onPointerLeave={() => hover(false)}>
      <div className="review-track">
        {reviews.map(({name, location, text}, i) =>
          <figure key={name} className="review" aria-label={`Recension ${i + 1} av ${reviews.length}`}>
            <figcaption>
              <div><strong>{name}</strong><span>{location}</span></div>
              <span className="review-stars" role="img" aria-label="5 av 5 stjärnor">
                {[1,2,3,4,5].map(n => <Star key={n} size={17} fill="currentColor" aria-hidden="true"/>)}
              </span>
            </figcaption>
            <blockquote>”{text}”</blockquote>
          </figure>
        )}
      </div>
    </div>
    <span className="review-status" aria-live={playing ? "off" : "polite"} aria-atomic="true">
      Recension {current + 1} av {reviews.length}. {reviews[current].name}, {reviews[current].location}.
    </span>
  </section>
}
