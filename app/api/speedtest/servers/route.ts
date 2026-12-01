import { NextResponse } from "next/server"

const API = "https://www.speedtest.net/api/js/servers"

type Upstream = {
  id?: number | string
  name?: string
  sponsor?: string
  url?: string
  distance?: number
}

function coordinate(value: string | null, limit: number) {
  if (value === null || value.trim() === "") return null
  const parsed = Number(value)
  return Number.isFinite(parsed) && Math.abs(parsed) <= limit ? parsed : null
}

async function query(params: URLSearchParams): Promise<Upstream[]> {
  const response = await fetch(`${API}?${params}`, {
    headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" },
    cache: "no-store",
    signal: AbortSignal.timeout(4000),
  })
  if (!response.ok) return []
  const data: unknown = await response.json()
  return Array.isArray(data) ? (data as Upstream[]) : []
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)

  const lat =
    coordinate(searchParams.get("lat"), 90) ??
    coordinate(request.headers.get("x-vercel-ip-latitude"), 90)
  const lon =
    coordinate(searchParams.get("lon"), 180) ??
    coordinate(request.headers.get("x-vercel-ip-longitude"), 180)
  const search = (searchParams.get("search") ?? "").slice(0, 60).trim()

  const base = { engine: "js", https_functional: "true", limit: "10" }
  const queries: URLSearchParams[] = []

  if (lat !== null && lon !== null) {
    queries.push(
      new URLSearchParams({ ...base, lat: String(lat), lon: String(lon) })
    )
  }
  if (search) {
    queries.push(new URLSearchParams({ ...base, search }))
  }
  if (queries.length === 0) queries.push(new URLSearchParams(base))

  const settled = await Promise.allSettled(queries.map(query))
  const seen = new Set<string>()
  const servers: Array<{
    id: string
    name: string
    location: string
    base: string
    distance?: number
  }> = []

  for (const result of settled) {
    if (result.status !== "fulfilled") continue

    for (const item of result.value) {
      if (item.id === undefined || !item.url) continue

      const id = `ookla:${item.id}`
      if (seen.has(id)) continue

      const root = item.url
        .replace(/^http:\/\//i, "https://")
        .replace(/upload\.php.*$/i, "")
      if (!root.startsWith("https://") || !root.endsWith("/")) continue

      seen.add(id)
      servers.push({
        id,
        name: item.sponsor || item.name || "Server",
        location: item.name ?? "",
        base: root,
        distance: typeof item.distance === "number" ? item.distance : undefined,
      })
    }
  }

  return NextResponse.json(
    { servers: servers.slice(0, 16) },
    { headers: { "Cache-Control": "private, max-age=3600" } }
  )
}
