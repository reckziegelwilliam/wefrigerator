// Server-only forwarder. Never proxy cookies, query strings, user agents or client IPs.
const hosts = ["wefrigerator.com", "www.wefrigerator.com", "wefrigerator.vercel.app"]
const site = "fridges"
async function forward(request: Request, endpoint: string | undefined): Promise<Response> {
  const origin = request.headers.get("origin") ?? ""
  const size = Number(request.headers.get("content-length"))
  if (!endpoint || !/^https:\/\/[a-z0-9.-]+\/api\/eor$/.test(endpoint)) return new Response(null, { status: 404 })
  if (!hosts.some(host => origin === "https://" + host) ||
    request.headers.get("content-type") !== "application/json" ||
    request.headers.get("sec-gpc") === "1" || request.headers.get("dnt") === "1" ||
    !Number.isInteger(size) || size < 1 || size > 512) return new Response(null, { status: 400 })
  try {
    const data = await request.json()
    if (data?.site !== site || Object.keys(data).sort().join(",") !== "browser,channel,event,key,medium,site,topic" ||
        Object.values(data).some(v => typeof v !== "string" || !/^[a-z0-9-]{0,40}$/.test(v)))
      return new Response(null, { status: 400 })
    const result = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json", origin },
      body: JSON.stringify(data), redirect: "error", signal: AbortSignal.timeout(3000) })
    return new Response(null, { status: result.status === 204 ? 204 : 503 })
  } catch {
    return new Response(null, { status: 400 })
  }
}

export async function POST(request: Request) {
  return forward(request, process.env.EOR_RECEIVER)
}
