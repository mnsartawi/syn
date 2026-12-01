"use client"

import { ArrowUpRight, Compass, RefreshCw } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import { isHttpUrl, isRecord } from "@/lib/widget-helpers"

import { WidgetCard, WidgetHeader } from "./widget-card"

type DiscoverSite = {
  id?: string
  name: string
  domain: string
  url: string
  description: string
}

const fallbackSites: DiscoverSite[] = [
  {
    name: "Are.na",
    domain: "are.na",
    url: "https://www.are.na",
    description: "A quiet social network for collecting ideas and references.",
  },
  {
    name: "Nautilus",
    domain: "nautilus.org",
    url: "https://nautil.us",
    description: "Science and culture, told through long-form stories.",
  },
  {
    name: "Aeon",
    domain: "aeon.co",
    url: "https://aeon.co",
    description: "Philosophy, science, and big ideas, thoughtfully explored.",
  },
  {
    name: "The Marginalian",
    domain: "themarginalian.org",
    url: "https://www.themarginalian.org",
    description: "Maria Popova on art, science, and the search for meaning.",
  },
  {
    name: "Dense Discovery",
    domain: "densediscovery.com",
    url: "https://www.densediscovery.com",
    description: "A thoughtful weekly newsletter about design and technology.",
  },
  {
    name: "Uses This",
    domain: "usesthis.com",
    url: "https://usesthis.com",
    description: "Interviews about the tools creative people use to work.",
  },
  {
    name: "Awwwards",
    domain: "awwwards.com",
    url: "https://www.awwwards.com",
    description: "A showcase of the web's most inventive design.",
  },
  {
    name: "It's Nice That",
    domain: "itsnicethat.com",
    url: "https://www.itsnicethat.com",
    description: "Daily inspiration from across the creative world.",
  },
  {
    name: "The Pudding",
    domain: "pudding.cool",
    url: "https://pudding.cool",
    description: "Visual essays that explain culture with data.",
  },
  {
    name: "Observable",
    domain: "observablehq.com",
    url: "https://observablehq.com",
    description: "Explore, build, and share interactive data visualizations.",
  },
  {
    name: "Read Something Great",
    domain: "readsomethinggreat.com",
    url: "https://www.readsomethinggreat.com",
    description:
      "A handpicked collection of excellent reads from around the web.",
  },
  {
    name: "Every",
    domain: "every.to",
    url: "https://every.to",
    description: "Essays and tools for people building with ideas.",
  },
  {
    name: "Hacker News",
    domain: "news.ycombinator.com",
    url: "https://news.ycombinator.com",
    description: "The latest from the technology and startup community.",
  },
  {
    name: "Product Hunt",
    domain: "producthunt.com",
    url: "https://www.producthunt.com",
    description: "New products, tools, and experiments from makers.",
  },
  {
    name: "99% Invisible",
    domain: "99percentinvisible.org",
    url: "https://99percentinvisible.org",
    description: "Stories about the unnoticed design of everyday life.",
  },
  {
    name: "Letters of Note",
    domain: "lettersofnote.com",
    url: "https://lettersofnote.com",
    description: "Fascinating letters from history, shared in full.",
  },
  {
    name: "The Public Domain Review",
    domain: "publicdomainreview.org",
    url: "https://publicdomainreview.org",
    description: "Curious works from the history of art and ideas.",
  },
  {
    name: "Ness Labs",
    domain: "nesslabs.com",
    url: "https://nesslabs.com",
    description: "Science-backed ideas for thinking and working better.",
  },
]

const DISCOVER_HISTORY_KEY = "syn:discover-history:v1"

function DiscoverFavicon({ site }: { site: DiscoverSite }) {
  const [shouldLoad, setShouldLoad] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const timeout = window.setTimeout(() => setShouldLoad(true), 180)
    return () => window.clearTimeout(timeout)
  }, [])

  return (
    <Avatar
      size="sm"
      className="size-8 rounded-lg border border-border/40 bg-muted/40"
    >
      {shouldLoad && !failed ? (
        <Avatar.Image
          src={`https://icon.horse/icon/${encodeURIComponent(site.domain)}/64`}
          alt=""
          fit="contain"
          onError={() => setFailed(true)}
        />
      ) : null}
      <Avatar.Fallback className="bg-transparent text-xs font-medium text-muted-foreground">
        {site.name.charAt(0)}
      </Avatar.Fallback>
    </Avatar>
  )
}

async function fetchRecommendations(
  signal: AbortSignal,
  parameters: URLSearchParams
) {
  const query = parameters.toString()
  const response = await fetch(`/api/discover${query ? `?${query}` : ""}`, {
    signal,
    cache: "no-store",
  })
  if (!response.ok) throw new Error("Discover is unavailable.")

  const payload: unknown = await response.json()
  if (!isRecord(payload) || !Array.isArray(payload.recommendations)) {
    throw new Error("Discover returned invalid recommendations.")
  }

  const recommendations = payload.recommendations.flatMap((item) => {
    if (
      !isRecord(item) ||
      typeof item.name !== "string" ||
      typeof item.domain !== "string" ||
      typeof item.url !== "string" ||
      !isHttpUrl(item.url) ||
      typeof item.description !== "string"
    ) {
      return []
    }

    return [
      {
        id: typeof item.id === "string" ? item.id : item.url,
        name: item.name,
        domain: item.domain,
        url: item.url,
        description: item.description,
      },
    ]
  })

  if (recommendations.length === 0) {
    throw new Error("Discover returned no recommendations.")
  }

  return recommendations.slice(0, 3)
}

function DiscoverWidget() {
  const [recommendations, setRecommendations] = useState(
    fallbackSites.slice(0, 3)
  )
  const [loading, setLoading] = useState(true)
  const [showingFallback, setShowingFallback] = useState(false)
  const fallbackOffset = useRef(0)
  const controllerRef = useRef<AbortController | null>(null)
  const seenIdsRef = useRef<string[]>([])
  const seenDomainsRef = useRef<string[]>([])

  const loadRecommendations = useCallback(async () => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setLoading(true)
    setShowingFallback(false)

    try {
      const parameters = new URLSearchParams()
      if (seenIdsRef.current.length > 0) {
        parameters.set("exclude", seenIdsRef.current.join(","))
      }
      if (seenDomainsRef.current.length > 0) {
        parameters.set("domains", seenDomainsRef.current.join(","))
      }
      const nextRecommendations = await fetchRecommendations(
        controller.signal,
        parameters
      )
      if (!controller.signal.aborted) {
        setRecommendations(nextRecommendations)
        seenIdsRef.current = [
          ...new Set([
            ...seenIdsRef.current,
            ...nextRecommendations.flatMap((site) =>
              site.id ? [site.id] : []
            ),
          ]),
        ].slice(-240)
        seenDomainsRef.current = [
          ...new Set([
            ...seenDomainsRef.current,
            ...nextRecommendations.map((site) => site.name),
          ]),
        ].slice(-90)
        try {
          window.localStorage.setItem(
            DISCOVER_HISTORY_KEY,
            JSON.stringify({
              ids: seenIdsRef.current,
              domains: seenDomainsRef.current,
            })
          )
        } catch {
          // Keep the current recommendations even if browser storage is full.
        }
      }
    } catch {
      if (!controller.signal.aborted) {
        fallbackOffset.current += 3
        const start = fallbackOffset.current % fallbackSites.length
        setRecommendations(
          Array.from(
            { length: 3 },
            (_, index) => fallbackSites[(start + index) % fallbackSites.length]
          )
        )
        setShowingFallback(true)
      }
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null
        if (!controller.signal.aborted) setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DISCOVER_HISTORY_KEY)
      if (saved) {
        const parsed: unknown = JSON.parse(saved)
        if (isRecord(parsed)) {
          if (Array.isArray(parsed.ids)) {
            seenIdsRef.current = parsed.ids
              .filter(
                (id): id is string =>
                  typeof id === "string" && /^\d{1,12}$/.test(id)
              )
              .slice(-240)
          }
          if (Array.isArray(parsed.domains)) {
            seenDomainsRef.current = parsed.domains
              .filter(
                (domain): domain is string =>
                  typeof domain === "string" &&
                  /^[a-z0-9.-]{1,253}$/i.test(domain)
              )
              .slice(-90)
          }
        }
      }
    } catch {
      // Ignore invalid saved history and use a fresh feed.
    }
    void loadRecommendations()
    return () => controllerRef.current?.abort()
  }, [loadRecommendations])

  return (
    <WidgetCard className="gap-2">
      <WidgetHeader
        icon={Compass}
        title="Discover"
        action={
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            onClick={() => void loadRecommendations()}
            aria-label="Find new recommendations"
            disabled={loading}
            className="text-muted-foreground"
          >
            <RefreshCw className={loading ? "motion-safe:animate-spin" : ""} />
          </Button>
        }
      />

      <CardContent className="flex flex-1 flex-col">
        <ul className="-mx-2 space-y-0.5">
          {recommendations.map((site) => (
            <li key={site.id ?? site.domain}>
              <a
                href={site.url}
                target="_blank"
                rel="noreferrer"
                className="group/site -mx-2 flex items-start gap-2.5 rounded-xl px-2 py-2 transition-colors duration-200 hover:bg-muted/35"
              >
                <DiscoverFavicon site={site} />

                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-medium tracking-tight">
                      {site.name}
                    </span>
                    <span className="truncate text-[0.62rem] text-muted-foreground">
                      {site.domain}
                    </span>
                  </span>
                  <span className="mt-0.5 line-clamp-1 block text-xs leading-relaxed text-muted-foreground">
                    {site.description}
                  </span>
                </span>

                <ArrowUpRight
                  className="mt-1 size-3.5 flex-none text-muted-foreground/35 transition-all duration-200 group-hover/site:translate-x-0.5 group-hover/site:-translate-y-0.5 group-hover/site:text-foreground"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </a>
            </li>
          ))}
        </ul>
      </CardContent>
    </WidgetCard>
  )
}

export { DiscoverWidget }
