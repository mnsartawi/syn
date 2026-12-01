import { CardContent } from "@/components/ui/card"
import { useNow } from "@/hooks/use-now"

import { WidgetCard } from "./widget-card"

const pad = (value: number) => value.toString().padStart(2, "0")

function Colon() {
  return (
    <span
      aria-hidden="true"
      className="mx-[0.04em] -translate-y-[0.06em] text-foreground/25 motion-safe:animate-pulse"
    >
      :
    </span>
  )
}

function ClockWidget() {
  const now = useNow()
  const hours = now ? pad(now.getHours()) : "--"
  const minutes = now ? pad(now.getMinutes()) : "--"
  const seconds = now ? pad(now.getSeconds()) : "--"

  const date = now
    ? new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      }).format(now)
    : "Syncing with your local time"

  return (
    <WidgetCard>
      <div aria-hidden="true" className="h-8" />
      <CardContent className="flex flex-1 flex-col items-center justify-center gap-3">
        <time
          dateTime={now?.toISOString()}
          className="flex items-center text-6xl leading-none font-light tracking-tighter text-foreground tabular-nums sm:text-7xl"
        >
          <span>{hours}</span>
          <Colon />
          <span>{minutes}</span>
          <Colon />
          <span className="text-muted-foreground">{seconds}</span>
        </time>

        <p className="text-sm text-muted-foreground">{date}</p>
      </CardContent>
    </WidgetCard>
  )
}

export { ClockWidget }
