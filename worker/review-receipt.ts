// Independent of the HTML's Trustpilot navigation and any future Google endpoint.
// Save only a confirmed submission, using the existing private website inbox.
export const receiptScript = `
(() => {
  const form = document.getElementById("scandicaReviewForm")
  const thanks = document.getElementById("reviewThankYouView")
  const observer = new MutationObserver(async () => {
    if (thanks.classList.contains("hidden")) return
    observer.disconnect()
    const fields = new FormData(form)
    if (!fields.has("genuineExperience")) return
    const rating = Number(document.querySelector('#starsContainer [aria-checked="true"]')?.dataset.starValue)
    const key = crypto.randomUUID()
    const body = JSON.stringify({
      action:"review", key, rating, genuine:true, website:"",
      comment:fields.get("comment"), headline:fields.get("headline"), experienceDate:fields.get("experienceDate")
    })
    async function save() {
      const response = await fetch("/api/butik", {
        method:"POST", headers:{"Content-Type":"application/json"}, body, keepalive:true, credentials:"omit"
      })
      return response.ok && (await response.json()).id === key
    }
    try {
      if (await save()) return
    } catch {
      try { if (await save()) return } catch {}
    }
    const error = document.createElement("p")
    error.setAttribute("role","alert")
    error.textContent = "Vi kunde inte bekräfta att din recension sparades hos Scandica Sauna. Din text finns kvar här."
    thanks.replaceChildren(error, document.createTextNode(fields.get("comment")))
  })
  observer.observe(thanks, {attributes:true, attributeFilter:["class"]})
})()
`
