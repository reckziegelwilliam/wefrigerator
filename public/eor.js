// Generated with the eOR website kit. Only enable after testing the same-origin receiver.
(() => {
  "use strict"
  const config = {"enabled":true,"site":"fridges","topic":"wefrigerator","hosts":["wefrigerator.com","www.wefrigerator.com","wefrigerator.vercel.app"],"signals":[],"channels":{"x":"social","linkedin":"social","youtube":"video","shorts":"video","reels":"video","substack":"newsletter","github":"referral","website":"owned","portfolio":"owned","docs":"owned","bluesky":"social"},"homeOnly":true}
  if (!config || !config.enabled || location.protocol !== "https:" ||
      !config.hosts.includes(location.hostname) || window.top !== window.self) return
  const name = "eor-choice-v1-" + config.site
  const optedOut = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === "1"
  const publicPage = () => !/^\/(sign-in|sign-up|forgot-password|reset-password|verify|pay|s|admin|api|auth|login|account|settings|dashboard|private|client|operator|reset|invite)(\/|$)/i.test(location.pathname)
     && (!config.homeOnly || location.pathname === "/")
  if (!publicPage() || document.prerendering || location.port) return
  if (optedOut()) {
    try { localStorage.removeItem(name) } catch {}
    return
  }
  // Storage is optional. A blocked browser always defaults to off.
  const get = () => {
    try {
      const item = JSON.parse(localStorage.getItem(name))
      if (item && /^[0-9a-f]{32}$/.test(item.browser) && item.until > Date.now()) return item
      if (item) localStorage.removeItem(name)
    } catch {}
    return null
  }
  const save = item => {
    try { localStorage.setItem(name, JSON.stringify(item)); return true } catch { return false }
  }
  const readTags = () => {
    const q = new URLSearchParams(location.search)
    const fields = ["content", "source", "medium", "campaign"]
    if (fields.some(f => q.getAll("utm_" + f).length !== 1)) return null
    const [key,channel,medium,topic] = fields.map(f => q.get("utm_" + f))
    if (!/^[a-f0-9]{20}$/.test(key) || topic !== config.topic ||
        !Object.hasOwn(config.channels,channel) || config.channels[channel] !== medium) return null
    return {key,channel,medium,topic}
  }
  let delivery = Promise.resolve()
  const send = event => {
    if (event !== "visit" && !config.signals.includes(event)) return
    const item = get()
    if (!item || !publicPage() || optedOut()) return
    const {key,channel,medium,topic} = item.placement || {}
    const body = JSON.stringify({site:config.site,browser:item.browser,event,
      key:key || "",channel:channel || "",medium:medium || "",topic:topic || ""})
    delivery = delivery.then(async () => {
      if (get()?.browser !== item.browser || optedOut()) return
      await fetch("/api/eor", {method:"POST",headers:{"Content-Type":"application/json"},
        body,credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",keepalive:true})
    }).catch(() => {})
  }
  const observe = () => {
    if (!get() || !publicPage()) return
    if (document.querySelector("[data-eor-activation]")) send("activation")
  }
  const begin = () => {
    const item = get()
    if (!item) return
    if (!item.placement) {
      const tags = readTags()
      if (tags && !save({...item,placement:tags})) return
    }
    send("visit")
    observe()
  }
  function install() {
    if (!document.body || document.getElementById("eor-choice")) return
    const host = document.createElement("aside")
    host.id = "eor-choice"
    const shadow = host.attachShadow({mode:"open"})
    const box = document.createElement("div")
    box.style.cssText = "position:fixed;bottom:10px;left:10px;z-index:9999;font:13px/1.45 system-ui;color:#16232a;background:white;border:1px solid #bbc7cb;border-radius:10px;padding:6px;max-width:min(310px,86vw)"
    const button = document.createElement("button")
    button.type = "button"
    button.textContent = "Usage privacy"
    button.setAttribute("aria-expanded","false")
    const panel = document.createElement("div")
    panel.hidden = true
    const message = document.createElement("p")
    const choice = document.createElement("button")
    choice.type = "button"
    const render = () => {
      message.textContent = "Optional analytics count visits, campaign links and completed actions on this site. Allowing them stores a random browser ID on this device for up to seven days. Event records are kept for up to 35 days before deletion. Aggregate counts remain. Stop here at any time."
      choice.textContent = get() ? "Stop and remove browser ID" : "Allow for seven days"
    }
    choice.onclick = () => {
      if (get()) {
        try { localStorage.removeItem(name) } catch {}
      } else {
        if (optedOut()) return
        const bytes = crypto.getRandomValues(new Uint8Array(16))
        const browser = Array.from(bytes,n => n.toString(16).padStart(2,"0")).join("")
        if (!save({browser,until:Date.now()+604800000})) {
          message.textContent = "Storage unavailable. Analytics are off."
          return
        }
        begin()
      }
      render()
      panel.hidden = true
      button.setAttribute("aria-expanded","false")
      button.focus()
    }
    button.onclick = () => {
      render()
      panel.hidden = !panel.hidden
      button.setAttribute("aria-expanded",String(!panel.hidden))
    }
    panel.append(message,choice)
    box.append(button,panel)
    shadow.append(box)
    document.body.append(host)
    window.addEventListener("eor:activation",() => send("activation"))
    window.addEventListener("eor:conversion",() => send("conversion"))
    document.addEventListener("click",event => {
      if (event.isTrusted && event.target.closest?.("a[data-eor-download]")) send("download")
    },true)
    if (config.site === "map") {
      document.addEventListener("panelslotchange",e => {
        if (e.detail?.slot === "sources") send("conversion")
      })
    }
    if (config.site === "portfolio" || config.site === "benchmark") {
      const observer = new MutationObserver(records => {
        for (const r of records) for (const node of r.addedNodes) {
          if (node.nodeType === 1 && (node.matches("[data-eor-activation]") ||
              node.querySelector("[data-eor-activation]"))) { observe(); return }
        }
      })
      observer.observe(document.body,{childList:true,subtree:true})
    }
    begin()
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install,{once:true})
  else install()
})()
