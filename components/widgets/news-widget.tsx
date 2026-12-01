"use client"

import { ChevronDown, LoaderCircle, Newspaper, RefreshCw } from "lucide-react"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { usePersistentState } from "@/hooks/use-persistent-state"
import {
  hostnameOf,
  isHttpUrl,
  isRecord,
  relativeTime,
} from "@/lib/widget-helpers"

import { WidgetCard, WidgetHeader } from "./widget-card"
import { WidgetSkeleton, WidgetStatus, WidgetTabs } from "./widget-ui"

const STORAGE_KEY = "syn:news-widget"

const sources = [
  { value: "hackernews", label: "Hacker News" },
  { value: "devto", label: "Dev.to" },
] as const

type NewsSource = (typeof sources)[number]["value"]
type NewsTopic = "top" | "new" | "best" | "latest"

type NewsConfig = {
  source: NewsSource
  topic: NewsTopic
}

type NewsItem = {
  id: string
  title: string
  url: string
  meta: string
  publishedAt: number | null
}

const topics: Record<
  NewsSource,
  readonly { value: NewsTopic; label: string }[]
> = {
  hackernews: [
    { value: "top", label: "Top" },
    { value: "new", label: "New" },
    { value: "best", label: "Best" },
  ],
  devto: [
    { value: "top", label: "Top" },
    { value: "latest", label: "Latest" },
  ],
}

const defaultConfig: NewsConfig = { source: "hackernews", topic: "top" }

function readNewsConfig(value: unknown): NewsConfig | null {
  if (!isRecord(value)) return null

  const source = sources.some((item) => item.value === value.source)
    ? (value.source as NewsSource)
    : defaultConfig.source
  const topic = topics[source].some((item) => item.value === value.topic)
    ? (value.topic as NewsTopic)
    : topics[source][0].value

  return { source, topic }
}

async function fetchHackerNews(
  topic: NewsTopic,
  signal: AbortSignal
): Promise<NewsItem[]> {
  const listing =
    topic === "new"
      ? "newstories"
      : topic === "best"
        ? "beststories"
        : "topstories"
  const response = await fetch(
    `https://hacker-news.firebaseio.com/v0/${listing}.json`,
    { signal, cache: "no-store" }
  )

  if (!response.ok) throw new Error("Hacker News is unavailable.")

  const ids: unknown = await response.json()
  if (!Array.isArray(ids)) throw new Error("Hacker News returned no stories.")

  const items = await Promise.all(
    ids
      .filter((id): id is number => typeof id === "number")
      .slice(0, 6)
      .map(async (id) => {
        const itemResponse = await fetch(
          `https://hacker-news.firebaseio.com/v0/item/${id}.json`,
          { signal, cache: "no-store" }
        )
        if (!itemResponse.ok) return null

        const item: unknown = await itemResponse.json()
        if (
          !isRecord(item) ||
          typeof item.title !== "string" ||
          item.dead === true ||
          item.deleted === true
        ) {
          return null
        }

        const url =
          typeof item.url === "string" && isHttpUrl(item.url)
            ? item.url
            : `https://news.ycombinator.com/item?id=${id}`
        const domain = hostnameOf(url) || "news.ycombinator.com"
        const author = typeof item.by === "string" ? item.by : null

        return {
          id: String(id),
          title: item.title,
          url,
          meta: author ? `${domain} · ${author}` : domain,
          publishedAt: typeof item.time === "number" ? item.time * 1_000 : null,
        }
      })
  )

  return items.filter((item): item is NewsItem => item !== null)
}

async function fetchDevTo(
  topic: NewsTopic,
  signal: AbortSignal
): Promise<NewsItem[]> {
  const parameters = new URLSearchParams({ per_page: "6" })
  if (topic === "top") parameters.set("top", "1")

  const response = await fetch(
    `https://dev.to/api/articles?${parameters.toString()}`,
    { signal, cache: "no-store" }
  )

  if (!response.ok) throw new Error("Dev.to is unavailable.")

  const articles: unknown = await response.json()
  if (!Array.isArray(articles)) throw new Error("Dev.to returned no stories.")

  return articles.flatMap((article) => {
    if (
      !isRecord(article) ||
      typeof article.title !== "string" ||
      typeof article.url !== "string" ||
      !isHttpUrl(article.url)
    ) {
      return []
    }

    const author =
      isRecord(article.user) && typeof article.user.name === "string"
        ? article.user.name
        : "Dev.to"
    const readingTime =
      typeof article.reading_time_minutes === "number"
        ? `${article.reading_time_minutes} min read`
        : null
    const meta = [author, readingTime].filter(Boolean).join(" · ")
    const publishedAt =
      typeof article.published_at === "string"
        ? Date.parse(article.published_at)
        : null

    return [
      {
        id: String(article.id ?? article.url),
        title: article.title,
        url: article.url,
        meta,
        publishedAt: Number.isFinite(publishedAt) ? publishedAt : null,
      },
    ]
  })
}

function NewsWidget() {
  const [config, setConfig] = usePersistentState(
    STORAGE_KEY,
    defaultConfig,
    readNewsConfig
  )
  const [items, setItems] = useState<NewsItem[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    const load = config.source === "hackernews" ? fetchHackerNews : fetchDevTo

    load(config.topic, controller.signal)
      .then((stories) => {
        if (controller.signal.aborted) return
        setItems(stories)
        setStatus("ready")
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setStatus("error")
      })

    return () => controller.abort()
  }, [config.source, config.topic, refreshKey])

  function changeSource(source: NewsSource) {
    if (source === config.source) return

    setStatus("loading")
    setItems([])
    setConfig({ source, topic: topics[source][0].value })
  }

  function changeTopic(topic: NewsTopic) {
    if (topic === config.topic) return

    setStatus("loading")
    setItems([])
    setConfig((current) => ({ ...current, topic }))
  }

  function refresh() {
    setStatus("loading")
    setItems([])
    setRefreshKey((current) => current + 1)
  }

  return (
    <WidgetCard className="gap-3">
      <WidgetHeader
        icon={Newspaper}
        title="News feed"
        action={
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            onClick={refresh}
            disabled={status === "loading"}
            aria-label="Refresh headlines"
            className="text-muted-foreground"
          >
            {status === "loading" ? (
              <LoaderCircle className="motion-safe:animate-spin" />
            ) : (
              <RefreshCw />
            )}
          </Button>
        }
      />

      <CardContent className="flex flex-1 flex-col gap-2.5">
        <div className="flex items-center gap-1.5">
          <WidgetTabs
            label="News source"
            value={config.source}
            items={sources}
            onChange={changeSource}
            className="min-w-0 flex-1"
          />

          <DropdownMenu>
            <DropdownMenuTrigger
              type="button"
              aria-label="News category"
              className="inline-flex h-7 min-w-16 items-center justify-between gap-2 rounded-lg bg-muted/40 px-2 text-xs font-medium text-foreground transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:outline-none"
            >
              {topics[config.source].find(
                (topic) => topic.value === config.topic
              )?.label ?? "Top"}
              <ChevronDown
                className="size-3 text-muted-foreground"
                aria-hidden="true"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-28">
              <DropdownMenuRadioGroup
                value={config.topic}
                onValueChange={(value) => changeTopic(value as NewsTopic)}
              >
                {topics[config.source].map((topic) => (
                  <DropdownMenuRadioItem key={topic.value} value={topic.value}>
                    {topic.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {status === "loading" ? (
          <WidgetSkeleton rows={5} className="py-1" />
        ) : status === "error" ? (
          <WidgetStatus
            title="Headlines are out of reach"
            description="The feed could not be loaded. Check your connection and try again."
            action={
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={refresh}
              >
                Try again
              </Button>
            }
            tone="error"
            className="py-5"
          />
        ) : items.length === 0 ? (
          <WidgetStatus
            icon={Newspaper}
            title="No headlines yet"
            description="Try another category or refresh in a moment."
            className="py-5"
          />
        ) : (
          <ul
            data-lenis-prevent=""
            className="-mx-2 max-h-56 space-y-0.5 overflow-y-auto overscroll-contain pr-1"
          >
            {items.map((item) => (
              <li key={item.id}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group/story block rounded-lg px-2 py-1.5 transition-colors duration-200 hover:bg-muted/35"
                >
                  <span className="line-clamp-2 text-[0.8rem] leading-snug font-medium tracking-tight">
                    {item.title}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[0.63rem] text-muted-foreground">
                    <span className="truncate">{item.meta}</span>
                    {item.publishedAt ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="flex-none">
                          {relativeTime(item.publishedAt)}
                        </span>
                      </>
                    ) : null}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </WidgetCard>
  )
}

export { NewsWidget }
