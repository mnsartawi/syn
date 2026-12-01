"use client"

import {
  ArrowUpRight,
  Check,
  LoaderCircle,
  Pencil,
  RefreshCw,
  X,
} from "lucide-react"
import { useEffect, useState } from "react"
import type { FormEvent } from "react"
import { SiGithub } from "react-icons/si"

import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { usePersistentState } from "@/hooks/use-persistent-state"
import {
  dateKey,
  formatCompact,
  isRecord,
  lastNDays,
  relativeTime,
} from "@/lib/widget-helpers"
import { cn } from "@/lib/utils"

import { WidgetCard, WidgetHeader } from "./widget-card"
import { WidgetSkeleton, WidgetStatus } from "./widget-ui"

const STORAGE_KEY = "syn:github-widget"
const USERNAME_PATTERN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i

type GithubConfig = { username: string }

type GithubUser = {
  login: string
  name: string | null
  avatarUrl: string
  profileUrl: string
  publicRepos: number
  followers: number
}

type GithubEvent = {
  id: string
  type: string
  createdAt: string
  repoName: string
  action: string | null
  commits: number
  refType: string | null
}

const defaultConfig: GithubConfig = { username: "octocat" }

function readGithubConfig(value: unknown): GithubConfig | null {
  if (!isRecord(value) || typeof value.username !== "string") return null

  const username = value.username.trim().replace(/^@/, "")
  return USERNAME_PATTERN.test(username) ? { username } : null
}

function readGithubUser(value: unknown): GithubUser | null {
  if (
    !isRecord(value) ||
    typeof value.login !== "string" ||
    typeof value.avatar_url !== "string" ||
    typeof value.html_url !== "string"
  ) {
    return null
  }

  return {
    login: value.login,
    name: typeof value.name === "string" ? value.name : null,
    avatarUrl: value.avatar_url,
    profileUrl: value.html_url,
    publicRepos:
      typeof value.public_repos === "number" ? value.public_repos : 0,
    followers: typeof value.followers === "number" ? value.followers : 0,
  }
}

function readGithubEvent(value: unknown): GithubEvent | null {
  if (
    !isRecord(value) ||
    (typeof value.id !== "string" && typeof value.id !== "number") ||
    typeof value.type !== "string" ||
    typeof value.created_at !== "string" ||
    !isRecord(value.repo) ||
    typeof value.repo.name !== "string"
  ) {
    return null
  }

  const payload = isRecord(value.payload) ? value.payload : {}

  return {
    id: String(value.id),
    type: value.type,
    createdAt: value.created_at,
    repoName: value.repo.name,
    action: typeof payload.action === "string" ? payload.action : null,
    commits: Array.isArray(payload.commits) ? payload.commits.length : 0,
    refType: typeof payload.ref_type === "string" ? payload.ref_type : null,
  }
}

function isContribution(type: string) {
  return type !== "WatchEvent" && type !== "MemberEvent"
}

function describeEvent(event: GithubEvent) {
  switch (event.type) {
    case "PushEvent":
      return `Pushed ${event.commits || 1} ${
        event.commits === 1 ? "commit" : "commits"
      } to ${event.repoName}`
    case "PullRequestEvent":
      return `${
        event.action
          ? event.action[0].toUpperCase() + event.action.slice(1)
          : "Updated"
      } a pull request in ${event.repoName}`
    case "IssuesEvent":
      return `${
        event.action
          ? event.action[0].toUpperCase() + event.action.slice(1)
          : "Updated"
      } an issue in ${event.repoName}`
    case "WatchEvent":
      return `Starred ${event.repoName}`
    case "ForkEvent":
      return `Forked ${event.repoName}`
    case "CreateEvent":
      return `Created ${event.refType || "a repository"} in ${event.repoName}`
    case "ReleaseEvent":
      return `Published a release in ${event.repoName}`
    case "IssueCommentEvent":
      return `Commented on an issue in ${event.repoName}`
    default:
      return `Was active in ${event.repoName}`
  }
}

function GithubWidget() {
  const [config, setConfig] = usePersistentState(
    STORAGE_KEY,
    defaultConfig,
    readGithubConfig
  )
  const [user, setUser] = useState<GithubUser | null>(null)
  const [events, setEvents] = useState<GithubEvent[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState("")
  const [refreshKey, setRefreshKey] = useState(0)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(config.username)
  const [formError, setFormError] = useState("")

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const [userResponse, eventsResponse] = await Promise.all([
          fetch(
            `https://api.github.com/users/${encodeURIComponent(config.username)}`,
            {
              signal: controller.signal,
              cache: "no-store",
              headers: { Accept: "application/vnd.github+json" },
            }
          ),
          fetch(
            `https://api.github.com/users/${encodeURIComponent(
              config.username
            )}/events/public?per_page=30`,
            {
              signal: controller.signal,
              cache: "no-store",
              headers: { Accept: "application/vnd.github+json" },
            }
          ),
        ])

        if (userResponse.status === 404 || eventsResponse.status === 404) {
          throw new Error("No GitHub user was found with that username.")
        }

        if (userResponse.status === 403 || eventsResponse.status === 403) {
          throw new Error(
            "GitHub is rate-limiting requests. Try again in a little while."
          )
        }

        if (!userResponse.ok || !eventsResponse.ok) {
          throw new Error("GitHub activity is unavailable right now.")
        }

        const [userData, eventData]: [unknown, unknown] = await Promise.all([
          userResponse.json(),
          eventsResponse.json(),
        ])
        const profile = readGithubUser(userData)
        if (!profile) throw new Error("GitHub returned an unexpected profile.")

        const nextEvents = Array.isArray(eventData)
          ? eventData.flatMap((event) => {
              const parsed = readGithubEvent(event)
              return parsed ? [parsed] : []
            })
          : []

        if (controller.signal.aborted) return

        setUser(profile)
        setEvents(nextEvents)
        setError("")
        setStatus("ready")
      } catch (reason) {
        if (controller.signal.aborted) return

        setUser(null)
        setEvents([])
        setError(
          reason instanceof Error
            ? reason.message
            : "GitHub activity is unavailable right now."
        )
        setStatus("error")
      }
    }

    load()

    return () => controller.abort()
  }, [config.username, refreshKey])

  const days = lastNDays(7)
  const counts = days.map(
    (day) =>
      events.filter(
        (event) =>
          isContribution(event.type) &&
          dateKey(new Date(event.createdAt)) === day.key
      ).length
  )
  const weekTotal = counts.reduce((total, count) => total + count, 0)
  const maxCount = Math.max(1, ...counts)

  function refresh() {
    if (status === "loading") return
    setStatus("loading")
    setRefreshKey((current) => current + 1)
  }

  function startEditing() {
    setDraft(config.username)
    setFormError("")
    setEditing(true)
  }

  function saveUsername(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const username = draft.trim().replace(/^@/, "")

    if (!USERNAME_PATTERN.test(username)) {
      setFormError("Enter a valid GitHub username.")
      return
    }

    setEditing(false)
    setFormError("")

    if (username !== config.username) {
      setStatus("loading")
      setUser(null)
      setEvents([])
      setConfig({ username })
    }
  }

  return (
    <WidgetCard className="gap-3">
      <WidgetHeader
        icon={SiGithub}
        title="GitHub activity"
        action={
          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={refresh}
              disabled={status === "loading"}
              aria-label="Refresh GitHub activity"
              className="text-muted-foreground"
            >
              {status === "loading" ? (
                <LoaderCircle className="motion-safe:animate-spin" />
              ) : (
                <RefreshCw />
              )}
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={startEditing}
              aria-label="Change GitHub username"
              className="text-muted-foreground"
            >
              <Pencil />
            </Button>
          </div>
        }
      />

      <CardContent className="flex flex-1 flex-col gap-3">
        {editing ? (
          <form onSubmit={saveUsername} className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5">
              <Input
                autoFocus
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="GitHub username"
                aria-label="GitHub username"
                aria-invalid={Boolean(formError)}
                maxLength={39}
                className="h-8 border-0 bg-muted/35 px-2.5 text-sm shadow-none focus-visible:ring-2 focus-visible:ring-ring/25"
              />
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                onClick={() => setEditing(false)}
                aria-label="Cancel username edit"
                className="text-muted-foreground"
              >
                <X />
              </Button>
              <Button
                type="submit"
                size="icon-sm"
                aria-label="Save GitHub username"
              >
                <Check />
              </Button>
            </div>
            {formError ? (
              <p className="text-[0.65rem] text-destructive">{formError}</p>
            ) : null}
          </form>
        ) : null}

        {status === "loading" ? (
          <div className="flex flex-1 flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <div className="size-9 rounded-xl bg-muted/60 motion-safe:animate-pulse" />
              <div className="flex-1 space-y-1.5">
                <div className="h-2.5 w-1/2 rounded-full bg-muted/60 motion-safe:animate-pulse" />
                <div className="h-2 w-2/3 rounded-full bg-muted/40 motion-safe:animate-pulse" />
              </div>
            </div>
            <WidgetSkeleton rows={3} />
          </div>
        ) : status === "error" ? (
          <WidgetStatus
            title="GitHub is quiet"
            description={error}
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
        ) : user ? (
          <>
            <div className="flex items-center gap-2.5">
              <Avatar
                size="sm"
                className="size-9 rounded-xl border border-border/40 bg-muted/50"
              >
                <Avatar.Image src={user.avatarUrl} alt="" />
                <Avatar.Fallback className="bg-transparent text-xs font-medium">
                  {user.login.charAt(0).toUpperCase()}
                </Avatar.Fallback>
              </Avatar>

              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-1">
                  <p className="truncate text-sm font-medium tracking-tight">
                    {user.name || user.login}
                  </p>
                  <a
                    href={user.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open ${user.login} on GitHub`}
                    className="text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <ArrowUpRight className="size-3" aria-hidden="true" />
                  </a>
                </div>
                <p className="truncate text-[0.65rem] text-muted-foreground">
                  @{user.login} · {formatCompact(user.publicRepos)} repos ·{" "}
                  {formatCompact(user.followers)} followers
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 text-[0.65rem]">
                <span className="text-muted-foreground">Public activity</span>
                <span className="text-muted-foreground tabular-nums">
                  {weekTotal} this week
                </span>
              </div>

              <div className="mt-1.5 flex h-8 items-end gap-1">
                {counts.map((count, index) => (
                  <div
                    key={days[index].key}
                    title={`${count} ${
                      count === 1 ? "event" : "events"
                    } on ${days[index].date.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}`}
                    className="flex h-full flex-1 items-end overflow-hidden rounded-[3px] bg-muted/35"
                  >
                    <div
                      className={cn(
                        "w-full rounded-[3px] transition-[height] duration-500",
                        dayKeyIsToday(days[index].key)
                          ? "bg-foreground/75"
                          : "bg-foreground/35"
                      )}
                      style={{
                        height: `${Math.max(8, (count / maxCount) * 100)}%`,
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className="mt-1 flex gap-1">
                {days.map((day) => (
                  <span
                    key={day.key}
                    className="flex-1 text-center text-[0.58rem] text-muted-foreground/70"
                  >
                    {day.weekday}
                  </span>
                ))}
              </div>
            </div>

            {events.length > 0 ? (
              <ul className="space-y-1.5">
                {events.slice(0, 3).map((event) => (
                  <li key={event.id} className="flex gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 size-1 flex-none rounded-full bg-foreground/25"
                    />
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-[0.72rem] leading-snug">
                        {describeEvent(event)}
                      </p>
                      <p className="mt-0.5 text-[0.6rem] text-muted-foreground">
                        {relativeTime(event.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[0.7rem] text-muted-foreground">
                No public activity in the last week.
              </p>
            )}
          </>
        ) : null}
      </CardContent>
    </WidgetCard>
  )
}

function dayKeyIsToday(key: string) {
  return key === dateKey()
}

export { GithubWidget }
