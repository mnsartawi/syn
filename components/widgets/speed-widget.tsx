"use client"

import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronDown,
  CircleArrowDown,
  CircleArrowUp,
  Gauge,
  LoaderCircle,
} from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"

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
import { isRecord } from "@/lib/widget-helpers"

import { WidgetCard } from "./widget-card"

const STORAGE_KEY = "syn:speed-widget"
const SERVER_KEY = "syn:speed-widget:server"
const CLOUDFLARE_URL = "https://speed.cloudflare.com"

const TEST_MS = 8000
const WARMUP_MS = 1500
const STREAMS = 4

type Speeds = {
  ping: number | null
  pingDown: number | null
  pingUp: number | null
  download: number | null
  upload: number | null
}

type Info = {
  ip: string | null
  isp: string | null
  serverName: string | null
  serverLocation: string | null
}

type SpeedResults = Speeds & Info & { testedAt: number | null }

type Phase = "idle" | "ping" | "download" | "upload" | "done" | "error"

type Server = {
  id: string
  name: string
  location: string
  base: string | null
}

type Candidate = Server & { latency: number }

type Meta = {
  ip: string | null
  isp: string | null
  lat: number | null
  lon: number | null
  colo: string | null
  city: string | null
  country: string | null
}

type Pool = { servers: Candidate[]; meta: Meta }

const emptySpeeds: Speeds = {
  ping: null,
  pingDown: null,
  pingUp: null,
  download: null,
  upload: null,
}

const emptyInfo: Info = {
  ip: null,
  isp: null,
  serverName: null,
  serverLocation: null,
}

const defaultResults: SpeedResults = {
  ...emptySpeeds,
  ...emptyInfo,
  testedAt: null,
}

function readSpeedResults(value: unknown): SpeedResults | null {
  if (!isRecord(value)) return null

  const readNumber = (key: string) => {
    const item = value[key]
    return typeof item === "number" && Number.isFinite(item)
      ? Math.max(0, item)
      : null
  }
  const readText = (key: string) => {
    const item = value[key]
    return typeof item === "string" ? item : null
  }

  return {
    ping: readNumber("ping"),
    pingDown: readNumber("pingDown"),
    pingUp: readNumber("pingUp"),
    download: readNumber("download"),
    upload: readNumber("upload"),
    ip: readText("ip"),
    isp: readText("isp"),
    serverName: readText("serverName"),
    serverLocation: readText("serverLocation"),
    testedAt: readNumber("testedAt"),
  }
}

function readServerPref(value: unknown): string | null {
  return typeof value === "string" ? value : null
}

function readServers(value: unknown): Server[] {
  if (!isRecord(value) || !Array.isArray(value.servers)) return []

  const servers: Server[] = []
  for (const item of value.servers) {
    if (!isRecord(item)) continue
    const { id, name, location, base } = item
    if (
      typeof id !== "string" ||
      typeof name !== "string" ||
      typeof base !== "string" ||
      !base.startsWith("https://")
    ) {
      continue
    }
    servers.push({
      id,
      name,
      location: typeof location === "string" ? location : "",
      base,
    })
  }
  return servers
}

function bust() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function latencyUrl(server: Server) {
  return server.base
    ? `${server.base}latency.txt?x=${bust()}`
    : `${CLOUDFLARE_URL}/__down?bytes=0&t=${bust()}`
}

function downloadUrl(server: Server) {
  return server.base
    ? `${server.base}random4000x4000.jpg?x=${bust()}`
    : `${CLOUDFLARE_URL}/__down?bytes=25000000&t=${bust()}`
}

function uploadUrl(server: Server) {
  return server.base
    ? `${server.base}upload.php?x=${bust()}`
    : `${CLOUDFLARE_URL}/__up?t=${bust()}`
}

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer)
        resolve()
      },
      { once: true }
    )
  })
}

function median(values: number[]) {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

async function pingOnce(server: Server, signal: AbortSignal, timeoutMs = 2500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const forward = () => controller.abort()
  signal.addEventListener("abort", forward, { once: true })

  try {
    const started = performance.now()
    const response = await fetch(latencyUrl(server), {
      signal: controller.signal,
      cache: "no-store",
    })
    if (!response.ok) throw new Error("Latency probe failed")
    await response.arrayBuffer()
    return performance.now() - started
  } finally {
    clearTimeout(timer)
    signal.removeEventListener("abort", forward)
  }
}

function monitorLatency(
  server: Server,
  signal: AbortSignal,
  onUpdate: (ms: number) => void
) {
  const samples: number[] = []
  let active = true

  void (async () => {
    while (active && !signal.aborted) {
      try {
        samples.push(await pingOnce(server, signal))
        const current = median(samples)
        if (current !== null && active) onUpdate(current)
      } catch {}
      await sleep(250, signal)
    }
  })()

  return () => {
    active = false
    return median(samples)
  }
}

async function fetchMeta(signal: AbortSignal): Promise<Meta> {
  const empty: Meta = {
    ip: null,
    isp: null,
    lat: null,
    lon: null,
    colo: null,
    city: null,
    country: null,
  }

  try {
    const response = await fetch(`${CLOUDFLARE_URL}/meta`, {
      signal,
      cache: "no-store",
    })
    if (!response.ok) return empty
    const data: unknown = await response.json()
    if (!isRecord(data)) return empty

    const text = (key: string) => {
      const item = data[key]
      return typeof item === "string" && item ? item : null
    }
    const num = (key: string) => {
      const item = data[key]
      const parsed =
        typeof item === "number"
          ? item
          : typeof item === "string"
            ? Number(item)
            : Number.NaN
      return Number.isFinite(parsed) ? parsed : null
    }

    return {
      ip: text("clientIp"),
      isp: text("asOrganization"),
      lat: num("latitude"),
      lon: num("longitude"),
      colo: text("colo")?.toUpperCase() ?? null,
      city: text("city"),
      country: text("country"),
    }
  } catch {
    return empty
  }
}

function regionName(code: string | null) {
  if (!code) return null
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? null
  } catch {
    return null
  }
}

async function loadPool(signal: AbortSignal): Promise<Pool> {
  const meta = await fetchMeta(signal)

  const cloudflare: Server = {
    id: "cloudflare",
    name: "Cloudflare",
    location:
      [meta.city, meta.colo].filter(Boolean).join(" · ") || "Nearest edge",
    base: null,
  }

  let listed: Server[] = []
  try {
    const params = new URLSearchParams()
    if (meta.lat !== null && meta.lon !== null) {
      params.set("lat", String(meta.lat))
      params.set("lon", String(meta.lon))
    }
    const country = regionName(meta.country)
    if (country) params.set("search", country)

    const response = await fetch(`/api/speedtest/servers?${params}`, { signal })
    if (response.ok) listed = readServers(await response.json())
  } catch {}

  const probed = await Promise.all(
    [cloudflare, ...listed].map(async (server): Promise<Candidate | null> => {
      try {
        await pingOnce(server, signal)
        const first = await pingOnce(server, signal)
        const second = await pingOnce(server, signal)
        return { ...server, latency: Math.min(first, second) }
      } catch {
        return null
      }
    })
  )

  const servers = probed
    .filter((item): item is Candidate => item !== null)
    .sort((a, b) => a.latency - b.latency)

  if (!servers.some((server) => server.id === "cloudflare")) {
    servers.push({ ...cloudflare, latency: Number.POSITIVE_INFINITY })
  }

  return { servers, meta }
}

async function meter(
  getBytes: () => number,
  failure: Promise<never>,
  signal: AbortSignal,
  onSpeed: (mbps: number) => void
) {
  const start = performance.now()
  const recent: Array<[number, number]> = []
  const state: { baseline: [number, number] | null } = { baseline: null }

  const timer = setInterval(() => {
    const now = performance.now()
    const bytes = getBytes()
    recent.push([now, bytes])
    while (recent.length > 1 && now - recent[0][0] > 1000) recent.shift()

    const [earlier, earlierBytes] = recent[0]
    if (now > earlier) {
      onSpeed(
        ((bytes - earlierBytes) * 8) / ((now - earlier) / 1000) / 1_000_000
      )
    }
    if (!state.baseline && now - start >= WARMUP_MS) {
      state.baseline = [now, bytes]
    }
  }, 150)

  try {
    await Promise.race([sleep(TEST_MS, signal), failure])
  } finally {
    clearInterval(timer)
  }

  const end = performance.now()
  const total = getBytes()
  const [from, fromBytes] = state.baseline ?? [start, 0]

  if (total - fromBytes <= 0 || end <= from) throw new Error("No data received")
  return ((total - fromBytes) * 8) / ((end - from) / 1000) / 1_000_000
}

async function measureDownload(
  server: Server,
  signal: AbortSignal,
  onSpeed: (mbps: number) => void
) {
  const controller = new AbortController()
  const stop = () => controller.abort()
  signal.addEventListener("abort", stop, { once: true })

  let bytes = 0
  let fail: (reason?: unknown) => void = () => {}
  const failure = new Promise<never>((_, reject) => {
    fail = reject
  })

  const worker = async () => {
    try {
      while (!controller.signal.aborted) {
        const response = await fetch(downloadUrl(server), {
          signal: controller.signal,
          cache: "no-store",
        })
        if (!response.ok || !response.body) throw new Error("Download failed")

        const reader = response.body.getReader()
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          bytes += value.byteLength
        }
      }
    } catch (error) {
      if (!controller.signal.aborted) fail(error)
    }
  }

  for (let index = 0; index < STREAMS; index += 1) void worker()

  try {
    return await meter(() => bytes, failure, signal, onSpeed)
  } finally {
    controller.abort()
    signal.removeEventListener("abort", stop)
  }
}

async function measureUpload(
  server: Server,
  signal: AbortSignal,
  onSpeed: (mbps: number) => void
) {
  const payload = new Blob([new Uint8Array(4 * 1024 * 1024)])
  const loaded = new Array<number>(STREAMS).fill(0)
  const requests = new Set<XMLHttpRequest>()
  let completed = 0
  let stopped = false

  let fail: (reason?: unknown) => void = () => {}
  const failure = new Promise<never>((_, reject) => {
    fail = reject
  })

  const launch = (slot: number) => {
    if (stopped) return

    const request = new XMLHttpRequest()
    requests.add(request)
    request.open("POST", uploadUrl(server))
    request.upload.onprogress = (event) => {
      loaded[slot] = event.loaded
    }
    request.onload = () => {
      requests.delete(request)
      if (request.status >= 400) {
        fail(new Error("Upload failed"))
        return
      }
      completed += payload.size
      loaded[slot] = 0
      launch(slot)
    }
    request.onerror = () => {
      if (!stopped) fail(new Error("Upload failed"))
    }
    request.send(payload)
  }

  for (let slot = 0; slot < STREAMS; slot += 1) launch(slot)

  const getBytes = () => completed + loaded.reduce((sum, item) => sum + item, 0)

  try {
    return await meter(getBytes, failure, signal, onSpeed)
  } finally {
    stopped = true
    requests.forEach((request) => request.abort())
  }
}

function formatSpeed(value: number | null) {
  if (value === null) return "—"
  return value.toFixed(2)
}

const SCALE = [0, 5, 10, 50, 100, 250, 500, 750, 1000]
const SCALE_DEG = [0, 30, 63, 99, 135, 171, 207, 243, 270]

function speedToDeg(value: number) {
  const speed = Math.min(Math.max(value, 0), 1000)
  for (let index = 1; index < SCALE.length; index += 1) {
    if (speed <= SCALE[index]) {
      const fraction =
        (speed - SCALE[index - 1]) / (SCALE[index] - SCALE[index - 1])
      return (
        SCALE_DEG[index - 1] +
        fraction * (SCALE_DEG[index] - SCALE_DEG[index - 1])
      )
    }
  }
  return 270
}

const CENTER = 143
const RADIUS = 130
const GRADIENT_DOWN =
  "https://r.cdnst.net/assets/gauge-gradient-dl-multi-web-C__WQ3QL.png"
const GRADIENT_UP =
  "https://r.cdnst.net/assets/gauge-gradient-ul-multi-web-BaUcwGfE.png"

function polar(angle: number, radius: number): [string, string] {
  const radians = (angle * Math.PI) / 180
  return [
    (CENTER + Math.cos(radians) * radius).toFixed(2),
    (CENTER + Math.sin(radians) * radius).toFixed(2),
  ]
}

const ARC_START = polar(135, RADIUS)
const ARC_END = polar(45, RADIUS)
const ARC_PATH = `M${ARC_START[0]} ${ARC_START[1]} A${RADIUS} ${RADIUS} 0 1 1 ${ARC_END[0]} ${ARC_END[1]}`

function SpeedGauge({
  value,
  phase,
}: {
  value: number
  phase: "download" | "upload"
}) {
  const upload = phase === "upload"
  const degrees = speedToDeg(value)

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[20rem]">
      <svg
        viewBox="0 0 285 285"
        className="absolute inset-0 size-full overflow-visible"
        role="img"
        aria-label={`Speed gauge: ${formatSpeed(value)} megabits per second`}
      >
        <defs>
          <linearGradient
            id="speed-needle"
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="143"
            x2="0"
            y2="58"
          >
            <stop offset="0%" stopColor="var(--foreground)" stopOpacity="0" />
            <stop
              offset="100%"
              stopColor="var(--foreground)"
              stopOpacity="0.9"
            />
          </linearGradient>
          <mask
            id="speed-progress"
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="285"
            height="285"
          >
            <path
              d={ARC_PATH}
              pathLength="270"
              fill="none"
              stroke="white"
              strokeWidth="23"
              strokeDasharray={`${degrees.toFixed(2)} 400`}
              className="transition-[stroke-dasharray] duration-200 ease-linear motion-reduce:transition-none"
            />
          </mask>
        </defs>
        <path
          d={ARC_PATH}
          pathLength="270"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.1"
          strokeWidth="23"
        />
        <image
          href={upload ? GRADIENT_UP : GRADIENT_DOWN}
          x="0"
          y="0"
          width="285"
          height="285"
          preserveAspectRatio="xMidYMid slice"
          mask="url(#speed-progress)"
        />
        <g className="fill-current text-[13px] font-semibold">
          {SCALE.map((mark, index) => {
            const [x, y] = polar(135 + SCALE_DEG[index], 100)
            return (
              <text
                key={mark}
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                opacity={mark <= 250 || value >= mark ? 0.8 : 0.4}
              >
                {mark}
              </text>
            )
          })}
        </g>
        <g
          className="transition-transform duration-200 ease-linear motion-reduce:transition-none"
          style={{
            transformOrigin: `${CENTER}px ${CENTER}px`,
            transform: `rotate(${(degrees - 135).toFixed(2)}deg)`,
          }}
        >
          <path
            d="M 133, 143 L 153, 143 L 148, 58 L 138, 58 Z"
            fill="url(#speed-needle)"
          />
        </g>
      </svg>
      <div className="absolute inset-x-0 top-[82%] flex -translate-y-1/2 flex-col items-center">
        <span className="text-3xl leading-none font-light tracking-tight tabular-nums">
          {formatSpeed(value)}
        </span>
        <span className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          {upload ? (
            <CircleArrowUp className="size-4 text-chart-4" aria-hidden="true" />
          ) : (
            <CircleArrowDown
              className="size-4 text-chart-2"
              aria-hidden="true"
            />
          )}
          Mbps
        </span>
      </div>
    </div>
  )
}

function Metric({
  label,
  icon,
  value,
}: {
  label: string
  icon: ReactNode
  value: number | null
}) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {label} Mbps
        </span>
      </div>
      <p className="mt-1 truncate text-3xl leading-none font-light tracking-tight tabular-nums sm:text-4xl">
        {formatSpeed(value)}
      </p>
    </div>
  )
}

function Latency({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium tabular-nums">
        {value === null ? "—" : Math.round(value)}
      </span>
      <span className="text-muted-foreground">ms</span>
    </div>
  )
}

function SpeedWidget() {
  const [results, setResults] = usePersistentState(
    STORAGE_KEY,
    defaultResults,
    readSpeedResults
  )
  const [serverPref, setServerPref] = usePersistentState<string>(
    SERVER_KEY,
    "auto",
    readServerPref
  )
  const [live, setLive] = useState<Speeds>(emptySpeeds)
  const [liveInfo, setLiveInfo] = useState<Info>(emptyInfo)
  const [gauge, setGauge] = useState(0)
  const [testing, setTesting] = useState(false)
  const [phase, setPhase] = useState<Phase>("idle")
  const [error, setError] = useState("")
  const [pool, setPool] = useState<Pool | null>(null)
  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => controllerRef.current?.abort()
  }, [])

  async function ensurePool() {
    if (pool || testing) return

    const controller = new AbortController()
    try {
      setPool(await loadPool(controller.signal))
    } catch {}
  }

  async function runTest() {
    if (testing) return

    const controller = new AbortController()
    const { signal } = controller
    controllerRef.current = controller

    setTesting(true)
    setError("")
    setPhase("ping")
    setGauge(0)
    setLive(emptySpeeds)
    setLiveInfo(emptyInfo)

    const measure = async (target: Candidate): Promise<Speeds> => {
      setPhase("ping")
      setGauge(0)

      await pingOnce(target, signal).catch(() => null)
      const samples: number[] = []
      for (let index = 0; index < 6; index += 1) {
        samples.push(await pingOnce(target, signal))
      }
      const ping = median(samples)
      setLive((current) => ({ ...current, ping }))

      setPhase("download")
      setGauge(0)
      let stopLatency = monitorLatency(target, signal, (pingDown) =>
        setLive((current) => ({ ...current, pingDown }))
      )
      let download: number
      let pingDown: number | null
      try {
        download = await measureDownload(target, signal, setGauge)
      } finally {
        pingDown = stopLatency()
      }
      setLive((current) => ({ ...current, download, pingDown }))

      setPhase("upload")
      setGauge(0)
      stopLatency = monitorLatency(target, signal, (pingUp) =>
        setLive((current) => ({ ...current, pingUp }))
      )
      let upload: number
      let pingUp: number | null
      try {
        upload = await measureUpload(target, signal, setGauge)
      } finally {
        pingUp = stopLatency()
      }

      return { ping, pingDown, pingUp, download, upload }
    }

    try {
      const nextPool = await loadPool(signal)
      if (signal.aborted) return
      setPool(nextPool)

      let server =
        nextPool.servers.find((item) => item.id === serverPref) ??
        nextPool.servers[0]

      const describe = (target: Server): Info => ({
        ip: nextPool.meta.ip,
        isp: nextPool.meta.isp,
        serverName: target.name,
        serverLocation: target.location,
      })

      setLiveInfo(describe(server))

      let measured: Speeds
      try {
        measured = await measure(server)
      } catch (failure) {
        const fallback = nextPool.servers.find(
          (item) => item.id === "cloudflare"
        )
        if (signal.aborted || !fallback || server.base === null) throw failure

        server = fallback
        setLive(emptySpeeds)
        setLiveInfo(describe(server))
        measured = await measure(server)
      }

      if (signal.aborted) return

      setLive(measured)
      setResults({ ...measured, ...describe(server), testedAt: Date.now() })
      setPhase("done")
    } catch {
      if (signal.aborted) return

      setError(
        "The speed test could not finish. Check your connection and try again."
      )
      setPhase("error")
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null
      if (!signal.aborted) setTesting(false)
    }
  }

  const view = testing ? live : results
  const info = testing ? liveInfo : results
  const upload = testing && phase === "upload"
  const gaugeValue = testing ? gauge : (results.download ?? 0)

  const selectedLabel =
    serverPref === "auto"
      ? "Automatic"
      : (pool?.servers.find((item) => item.id === serverPref)?.name ??
        results.serverName ??
        "Automatic")

  const caption = testing
    ? phase === "ping"
      ? "Finding the closest server…"
      : phase === "download"
        ? "Testing download…"
        : "Testing upload…"
    : info.serverName
      ? [info.serverName, info.serverLocation, info.isp]
          .filter(Boolean)
          .join(" · ")
      : "Pick a server or let it choose the closest."

  return (
    <WidgetCard className="gap-3">
      <CardContent className="flex flex-1 flex-col gap-4 px-5 py-5">
        <div className="grid grid-cols-2 gap-5">
          <Metric
            label="Download"
            icon={
              <ArrowDownToLine
                className="size-4 text-chart-2"
                aria-hidden="true"
              />
            }
            value={view.download}
          />
          <Metric
            label="Upload"
            icon={
              <ArrowUpFromLine
                className="size-4 text-chart-4"
                aria-hidden="true"
              />
            }
            value={view.upload}
          />
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <Latency label="Ping" value={view.ping} />
          <Latency label="Down" value={view.pingDown} />
          <Latency label="Up" value={view.pingUp} />
        </div>

        <SpeedGauge value={gaugeValue} phase={upload ? "upload" : "download"} />

        <p
          aria-live="polite"
          className="truncate text-center text-xs text-muted-foreground"
        >
          {caption}
        </p>

        <div className="mt-auto flex items-center justify-between gap-3">
          <DropdownMenu
            onOpenChange={(open) => {
              if (open) void ensurePool()
            }}
          >
            <DropdownMenuTrigger
              disabled={testing}
              aria-label="Server"
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-32 min-w-0 justify-between"
                />
              }
            >
              <span className="truncate">{selectedLabel}</span>
              <ChevronDown className="opacity-60" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              className="w-max"
              style={{
                width: "max-content",
                minWidth: "11rem",
                maxWidth: "15rem",
              }}
            >
              <DropdownMenuRadioGroup
                value={serverPref}
                onValueChange={setServerPref}
              >
                <DropdownMenuRadioItem value="auto">
                  Automatic
                </DropdownMenuRadioItem>
                {pool?.servers.slice(0, 6).map((server) => (
                  <DropdownMenuRadioItem key={server.id} value={server.id}>
                    <span className="whitespace-nowrap">{server.name}</span>
                    {Number.isFinite(server.latency) ? (
                      <span className="ml-auto pl-4 text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                        {Math.round(server.latency)} ms
                      </span>
                    ) : null}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            type="button"
            size="sm"
            onClick={runTest}
            disabled={testing}
            className="shrink-0"
          >
            {testing ? (
              <LoaderCircle className="motion-safe:animate-spin" />
            ) : (
              <Gauge />
            )}
            {testing
              ? "Testing…"
              : results.testedAt
                ? "Test again"
                : "Run test"}
          </Button>
        </div>

        {error ? (
          <p className="text-[0.65rem] leading-relaxed text-destructive">
            {error}
          </p>
        ) : null}
      </CardContent>
    </WidgetCard>
  )
}

export { SpeedWidget }
