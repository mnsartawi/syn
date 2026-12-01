import { hostnameOf, isHttpUrl, isRecord } from "@/lib/widget-helpers"

const HACKER_NEWS_API = "https://hacker-news.firebaseio.com/v0"
const BATCH_SIZE = 12
const MAX_FRESH_ITEMS = 72

type DiscoverRecommendation = {
  id: string
  name: string
  domain: string
  url: string
  description: string
}

function shuffled<T>(items: T[]) {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[randomIndex]] = [result[randomIndex], result[index]]
  }
  return result
}

function readStory(value: unknown): DiscoverRecommendation | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "number" ||
    value.type !== "story" ||
    value.dead === true ||
    value.deleted === true ||
    typeof value.title !== "string" ||
    typeof value.url !== "string" ||
    !isHttpUrl(value.url)
  ) {
    return null
  }

  const domain = hostnameOf(value.url)
  if (!domain || domain === "news.ycombinator.com") return null

  return {
    id: String(value.id),
    name: domain,
    domain,
    url: value.url,
    description: value.title.replace(/\s+/g, " ").trim(),
  }
}

async function fetchStories(
  ids: number[],
  signal: AbortSignal,
  excludedDomains: Set<string>,
  recommendations: Map<string, DiscoverRecommendation>,
  maximum: number
) {
  let requested = 0

  for (
    let offset = 0;
    offset < ids.length && recommendations.size < 3 && requested < maximum;
    offset += BATCH_SIZE
  ) {
    const batch = ids.slice(offset, offset + BATCH_SIZE)
    requested += batch.length
    const results = await Promise.allSettled(
      batch.map(async (id) => {
        const response = await fetch(`${HACKER_NEWS_API}/item/${id}.json`, {
          signal,
          cache: "no-store",
        })
        return response.ok ? readStory(await response.json()) : null
      })
    )

    for (const result of results) {
      if (result.status !== "fulfilled" || !result.value) continue
      const site = result.value
      if (excludedDomains.has(site.name) || recommendations.has(site.name)) {
        continue
      }
      recommendations.set(site.name, site)
      if (recommendations.size === 3) break
    }
  }

  return requested
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const excludedIds = new Set(
    (searchParams.get("exclude") ?? "")
      .split(",")
      .filter((id) => /^\d{1,12}$/.test(id))
      .slice(0, 240)
  )
  const excludedDomains = new Set(
    (searchParams.get("domains") ?? "")
      .split(",")
      .map((domain) => domain.trim().toLowerCase())
      .filter((domain) => /^[a-z0-9.-]{1,253}$/.test(domain))
      .slice(0, 90)
  )
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(9_000)])

  try {
    const feeds = await Promise.allSettled(
      ["showstories", "newstories"].map(async (feed) => {
        const response = await fetch(`${HACKER_NEWS_API}/${feed}.json`, {
          signal,
          cache: "no-store",
        })
        if (!response.ok) return []

        const payload: unknown = await response.json()
        return Array.isArray(payload)
          ? payload.filter(
              (id): id is number =>
                typeof id === "number" && Number.isInteger(id)
            )
          : []
      })
    )
    const ids = [
      ...new Set(
        feeds.flatMap((feed) => (feed.status === "fulfilled" ? feed.value : []))
      ),
    ]
    if (ids.length === 0) throw new Error("No stories are available.")

    const freshIds = shuffled(ids.filter((id) => !excludedIds.has(String(id))))
    const recommendations = new Map<string, DiscoverRecommendation>()

    const requestedFreshIds = await fetchStories(
      freshIds,
      signal,
      excludedDomains,
      recommendations,
      MAX_FRESH_ITEMS
    )
    if (recommendations.size < 3) {
      // If novelty filters ran out of results, keep scanning unseen stories
      // and allow domains from earlier refreshes again.
      await fetchStories(
        freshIds.slice(requestedFreshIds),
        signal,
        new Set(),
        recommendations,
        MAX_FRESH_ITEMS
      )
    }

    if (recommendations.size === 0) {
      return Response.json(
        { recommendations: [], error: "Discover is temporarily unavailable." },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      )
    }

    return Response.json(
      { recommendations: [...recommendations.values()] },
      { headers: { "Cache-Control": "no-store" } }
    )
  } catch {
    return Response.json(
      { recommendations: [], error: "Discover is temporarily unavailable." },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    )
  }
}
