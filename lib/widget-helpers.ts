export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID()
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`
}

export function dateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

export function lastNDays(count: number, today = new Date()) {
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - (count - 1 - index))

    return {
      date,
      key: dateKey(date),
      weekday: new Intl.DateTimeFormat("en-US", {
        weekday: "narrow",
      }).format(date),
      day: date.getDate(),
    }
  })
}

export function dayIndex(date = new Date()) {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  )
}

export function pickDaily<T>(
  items: readonly T[],
  offset = 0,
  date = new Date()
) {
  if (items.length === 0) return undefined

  return items[
    (((dayIndex(date) + offset) % items.length) + items.length) % items.length
  ]
}

export function relativeTime(value: string | number, now = Date.now()) {
  const timestamp = typeof value === "number" ? value : Date.parse(value)
  if (!Number.isFinite(timestamp)) return ""

  const diffMs = timestamp - now
  const diffMinutes = Math.round(diffMs / 60_000)

  if (Math.abs(diffMinutes) < 1) return "just now"

  try {
    const formatter = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" })

    if (Math.abs(diffMinutes) < 60) {
      return formatter.format(diffMinutes, "minute")
    }

    const diffHours = Math.round(diffMinutes / 60)
    if (Math.abs(diffHours) < 24) {
      return formatter.format(diffHours, "hour")
    }

    const diffDays = Math.round(diffHours / 24)
    if (Math.abs(diffDays) < 7) {
      return formatter.format(diffDays, "day")
    }

    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(new Date(timestamp))
  } catch {
    return ""
  }
}

export function formatCompact(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: value >= 1_000 ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value)
}

export function isHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === "http:" || url.protocol === "https:"
  } catch {
    return false
  }
}

export function hostnameOf(value: string) {
  try {
    return new URL(value).hostname.replace(/^www\./, "")
  } catch {
    return ""
  }
}

export function clampNumber(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}
