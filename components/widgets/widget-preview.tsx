import {
  CalendarCheck2,
  ChartCandlestick,
  Check,
  Clock,
  Clock3,
  Columns3,
  Compass,
  Gauge,
  GitBranch,
  Globe,
  Image as ImageIcon,
  Lightbulb,
  ListTodo,
  Newspaper,
  Quote,
  Search,
  Sparkles,
  StickyNote,
  TimerReset,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

import type { WidgetId } from "./catalog"

function MiniBar({ className }: { className?: string }) {
  return <div className={cn("h-1 rounded-full bg-foreground/10", className)} />
}

function PreviewShell({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-[0.45rem] border border-border/60 bg-background shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
      <div className="flex items-center gap-1 border-b border-border/40 px-1.5 py-1">
        <Icon
          className="size-1.5 flex-none text-muted-foreground"
          strokeWidth={2}
          aria-hidden="true"
        />
        <span className="truncate text-[0.38rem] font-medium tracking-tight text-muted-foreground">
          {label}
        </span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col p-1.5">{children}</div>
    </div>
  )
}

function ClockPreview() {
  return (
    <PreviewShell icon={Clock3} label="Clock">
      <div className="flex flex-1 flex-col justify-center">
        <p className="text-[0.85rem] leading-none font-medium tracking-tight tabular-nums">
          09:41
        </p>
        <div className="mt-1.5 flex items-center gap-1">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/10">
            <div className="h-full w-2/3 rounded-full bg-foreground/45" />
          </div>
          <span className="text-[0.34rem] text-muted-foreground">67%</span>
        </div>
        <p className="mt-1 text-[0.36rem] text-muted-foreground">
          Thursday, May 16
        </p>
      </div>
    </PreviewShell>
  )
}

function CountdownPreview() {
  return (
    <PreviewShell icon={Clock} label="Countdown">
      <div className="flex flex-1 flex-col justify-center">
        <div className="flex items-baseline gap-0.5">
          <span className="text-[0.8rem] font-medium tabular-nums">12</span>
          <span className="text-[0.32rem] text-muted-foreground">days</span>
          <span className="text-[0.55rem] text-muted-foreground/50">·</span>
          <span className="text-[0.55rem] font-medium tabular-nums">04</span>
          <span className="text-[0.32rem] text-muted-foreground">hrs</span>
        </div>
        <p className="mt-0.5 text-[0.36rem] text-muted-foreground">
          Launch day
        </p>
        <div className="mt-1 flex gap-0.5">
          <span className="h-0.5 flex-1 rounded-full bg-foreground/45" />
          <span className="h-0.5 flex-1 rounded-full bg-foreground/25" />
          <span className="h-0.5 flex-1 rounded-full bg-foreground/15" />
        </div>
      </div>
    </PreviewShell>
  )
}

function CustomPreview() {
  return (
    <PreviewShell icon={Sparkles} label="Custom">
      <div className="flex flex-1 flex-col items-center justify-center gap-1.5">
        <span className="flex size-5 items-center justify-center rounded-md bg-foreground/5">
          <Sparkles
            className="size-2.5 text-foreground/55"
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </span>
        <div className="w-4/5 space-y-1">
          <MiniBar className="w-full" />
          <MiniBar className="w-3/5" />
        </div>
      </div>
    </PreviewShell>
  )
}

function TodoPreview() {
  const rows = [true, false, false]

  return (
    <PreviewShell icon={ListTodo} label="To-do">
      <div className="flex flex-1 flex-col justify-center gap-1">
        {rows.map((done, index) => (
          <div key={index} className="flex items-center gap-1">
            <span
              className={cn(
                "flex size-1.5 flex-none items-center justify-center rounded-[2px] border",
                done
                  ? "border-foreground/45 bg-foreground/65 text-background"
                  : "border-foreground/20"
              )}
            >
              {done ? <Check className="size-1" strokeWidth={4} /> : null}
            </span>
            <MiniBar
              className={cn(
                done ? "w-2/3" : index === 1 ? "w-4/5" : "w-1/2",
                done && "opacity-50"
              )}
            />
          </div>
        ))}
      </div>
    </PreviewShell>
  )
}

function NotesPreview() {
  return (
    <PreviewShell icon={StickyNote} label="Quick notes">
      <div className="flex flex-1 flex-col">
        <div className="space-y-1">
          <MiniBar className="w-full" />
          <MiniBar className="w-11/12" />
          <MiniBar className="w-4/5" />
          <MiniBar className="w-2/3" />
        </div>
        <div className="mt-auto flex items-center gap-0.5 text-[0.32rem] text-muted-foreground">
          <Check className="size-1.5" strokeWidth={2.5} aria-hidden="true" />
          Saved
        </div>
      </div>
    </PreviewShell>
  )
}

function PomodoroPreview() {
  return (
    <PreviewShell icon={TimerReset} label="Pomodoro">
      <div className="flex flex-1 flex-col items-center justify-center gap-1">
        <span className="text-[0.72rem] leading-none font-light tabular-nums">
          25:00
        </span>
        <div className="h-1 w-4/5 overflow-hidden rounded-full bg-foreground/10">
          <div className="h-full w-1/3 rounded-full bg-foreground/45" />
        </div>
        <div className="flex gap-0.5">
          {["Focus", "Short", "Long"].map((label, index) => (
            <span
              key={label}
              className={cn(
                "rounded-[2px] px-1 py-0.5 text-[0.26rem]",
                index === 0
                  ? "bg-foreground/10 text-foreground"
                  : "text-muted-foreground"
              )}
            >
              {label}
            </span>
          ))}
        </div>
      </div>
    </PreviewShell>
  )
}

function HabitsPreview() {
  const rows = [
    [0, 1, 3, 4, 6],
    [1, 2, 5],
  ]

  return (
    <PreviewShell icon={CalendarCheck2} label="Habits">
      <div className="flex flex-1 flex-col justify-center gap-1.5">
        {rows.map((checked, row) => (
          <div key={row} className="flex items-center justify-between">
            {Array.from({ length: 7 }, (_, index) => (
              <span
                key={index}
                className={cn(
                  "size-1 rounded-full",
                  checked.includes(index)
                    ? "bg-foreground/55"
                    : "bg-foreground/10"
                )}
              />
            ))}
          </div>
        ))}
        <div className="mt-0.5 h-0.5 overflow-hidden rounded-full bg-foreground/10">
          <div className="h-full w-1/2 rounded-full bg-foreground/35" />
        </div>
      </div>
    </PreviewShell>
  )
}

function KanbanPreview() {
  return (
    <PreviewShell icon={Columns3} label="Mini kanban">
      <div className="grid flex-1 grid-cols-3 gap-0.5">
        {[0, 1, 2].map((column) => (
          <div
            key={column}
            className="flex min-w-0 flex-col gap-0.5 rounded-[2px] bg-foreground/[0.035] p-0.5"
          >
            <span className="truncate text-[0.26rem] text-muted-foreground">
              {["To do", "Doing", "Done"][column]}
            </span>
            {Array.from({ length: column === 2 ? 1 : 2 }, (_, index) => (
              <div
                key={index}
                className={cn(
                  "h-1.5 rounded-[1px] border border-border/40 bg-background",
                  column === 2 && "bg-foreground/5"
                )}
              />
            ))}
          </div>
        ))}
      </div>
    </PreviewShell>
  )
}

function WorldClockPreview() {
  const cities = [
    ["London", "09:41"],
    ["Tokyo", "17:41"],
    ["New York", "04:41"],
  ]

  return (
    <PreviewShell icon={Globe} label="World clock">
      <div className="flex flex-1 flex-col justify-center gap-1">
        {cities.map(([city, time]) => (
          <div key={city} className="flex items-center justify-between gap-1">
            <span className="truncate text-[0.36rem]">{city}</span>
            <span className="flex-none text-[0.4rem] font-medium tabular-nums">
              {time}
            </span>
          </div>
        ))}
      </div>
    </PreviewShell>
  )
}

function NewsPreview() {
  return (
    <PreviewShell icon={Newspaper} label="News feed">
      <div className="flex flex-1 flex-col justify-center gap-1.5">
        {[0, 1, 2].map((index) => (
          <div key={index} className="space-y-0.5">
            <MiniBar
              className={
                index === 0 ? "w-full" : index === 1 ? "w-11/12" : "w-4/5"
              }
            />
            <div className="h-0.5 w-1/3 rounded-full bg-foreground/5" />
          </div>
        ))}
      </div>
    </PreviewShell>
  )
}

function MarketPreview() {
  const rows = [
    ["BTC", "$67,240", "+2.4%", "text-emerald-600 dark:text-emerald-400"],
    ["AAPL", "$189.12", "-0.8%", "text-rose-600 dark:text-rose-400"],
  ]

  return (
    <PreviewShell icon={ChartCandlestick} label="Markets">
      <div className="flex flex-1 flex-col justify-center gap-1.5">
        {rows.map(([symbol, price, change, tone]) => (
          <div key={symbol} className="flex items-center justify-between gap-1">
            <span className="text-[0.38rem] font-medium">{symbol}</span>
            <div className="text-right">
              <p className="text-[0.38rem] leading-none font-medium tabular-nums">
                {price}
              </p>
              <p className={cn("mt-0.5 text-[0.3rem] tabular-nums", tone)}>
                {change}
              </p>
            </div>
          </div>
        ))}
      </div>
    </PreviewShell>
  )
}

function GithubPreview() {
  const heights = [30, 50, 40, 70, 55, 85, 60]

  return (
    <PreviewShell icon={GitBranch} label="GitHub activity">
      <div className="flex flex-1 flex-col justify-center gap-1.5">
        <div className="flex items-center gap-1">
          <span className="size-3 flex-none rounded-full bg-foreground/15" />
          <div className="min-w-0 flex-1 space-y-0.5">
            <MiniBar className="w-1/2" />
            <MiniBar className="h-0.5 w-1/3" />
          </div>
        </div>
        <div className="flex h-4 items-end gap-0.5">
          {heights.map((height, index) => (
            <span
              key={index}
              className="flex-1 rounded-[1px] bg-foreground/25"
              style={{ height: `${height}%` }}
            />
          ))}
        </div>
      </div>
    </PreviewShell>
  )
}

function SpeedPreview() {
  const stats = [
    ["24", "ms"],
    ["180", "down"],
    ["42", "up"],
  ]

  return (
    <PreviewShell icon={Gauge} label="Internet speed">
      <div className="flex flex-1 flex-col justify-center gap-1">
        <div className="grid grid-cols-3 gap-0.5 text-center">
          {stats.map(([value, label]) => (
            <div
              key={label}
              className="rounded-[3px] bg-foreground/[0.04] py-1"
            >
              <p className="text-[0.45rem] leading-none font-medium tabular-nums">
                {value}
              </p>
              <p className="mt-0.5 text-[0.26rem] text-muted-foreground">
                {label}
              </p>
            </div>
          ))}
        </div>
        <div className="h-0.5 overflow-hidden rounded-full bg-foreground/10">
          <div className="h-full w-2/3 rounded-full bg-foreground/40" />
        </div>
      </div>
    </PreviewShell>
  )
}

function PhotoPreview() {
  return (
    <PreviewShell icon={ImageIcon} label="Photo of the day">
      <div className="flex flex-1 flex-col gap-1">
        <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-[3px] bg-gradient-to-br from-sky-200/60 via-emerald-100/50 to-amber-100/60 dark:from-sky-950 dark:via-emerald-950/70 dark:to-amber-950/50">
          <ImageIcon
            className="size-3 text-foreground/30"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        </div>
        <MiniBar className="w-2/3" />
      </div>
    </PreviewShell>
  )
}

function QuotePreview() {
  return (
    <PreviewShell icon={Quote} label="Quote of the day">
      <div className="flex flex-1 flex-col justify-center gap-1">
        <Quote
          className="size-2.5 text-foreground/25"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <MiniBar className="w-full" />
        <MiniBar className="w-4/5" />
        <MiniBar className="mt-1 h-0.5 w-1/3" />
      </div>
    </PreviewShell>
  )
}

function InspirationPreview() {
  return (
    <PreviewShell icon={Lightbulb} label="Daily inspiration">
      <div className="flex flex-1 flex-col justify-center gap-1">
        <div className="flex gap-0.5">
          {["Thought", "Fact", "Challenge"].map((label, index) => (
            <span
              key={label}
              className={cn(
                "rounded-[2px] px-1 py-0.5 text-[0.26rem]",
                index === 0
                  ? "bg-foreground/10 text-foreground"
                  : "text-muted-foreground"
              )}
            >
              {label}
            </span>
          ))}
        </div>
        <MiniBar className="mt-0.5 w-full" />
        <MiniBar className="w-5/6" />
        <MiniBar className="w-1/3" />
      </div>
    </PreviewShell>
  )
}

function DiscoverPreview() {
  const tints = ["bg-sky-400/40", "bg-amber-400/40", "bg-emerald-400/40"]

  return (
    <PreviewShell icon={Compass} label="Discover">
      <div className="flex flex-1 flex-col justify-center gap-1">
        {tints.map((tint, index) => (
          <div key={tint} className="flex items-center gap-1">
            <span className={cn("size-2 flex-none rounded-[2px]", tint)} />
            <div className="min-w-0 flex-1 space-y-0.5">
              <MiniBar className={index === 0 ? "w-2/3" : "w-1/2"} />
              <div className="h-0.5 w-1/3 rounded-full bg-foreground/5" />
            </div>
          </div>
        ))}
      </div>
    </PreviewShell>
  )
}

function SearchPreview() {
  return (
    <PreviewShell icon={Search} label="Web search">
      <div className="flex flex-1 flex-col items-center justify-center gap-2">
        <span className="flex size-5 items-center justify-center rounded-full bg-foreground/5">
          <Search className="size-2.5 text-foreground/55" aria-hidden="true" />
        </span>
        <div className="flex h-3 w-full items-center gap-1 rounded border border-border/60 px-1">
          <Search
            className="size-1.5 text-muted-foreground"
            aria-hidden="true"
          />
          <MiniBar className="w-2/3" />
          <span className="ml-auto h-1.5 w-4 rounded-sm bg-foreground/10" />
        </div>
      </div>
    </PreviewShell>
  )
}

function WidgetPreview({ id }: { id: WidgetId }) {
  switch (id) {
    case "clock":
      return <ClockPreview />
    case "custom":
      return <CustomPreview />
    case "countdown":
      return <CountdownPreview />
    case "todo":
      return <TodoPreview />
    case "notes":
      return <NotesPreview />
    case "pomodoro":
      return <PomodoroPreview />
    case "habits":
      return <HabitsPreview />
    case "kanban":
      return <KanbanPreview />
    case "worldClock":
      return <WorldClockPreview />
    case "news":
      return <NewsPreview />
    case "market":
      return <MarketPreview />
    case "github":
      return <GithubPreview />
    case "speed":
      return <SpeedPreview />
    case "photo":
      return <PhotoPreview />
    case "quote":
      return <QuotePreview />
    case "inspiration":
      return <InspirationPreview />
    case "discover":
      return <DiscoverPreview />
    case "search":
      return <SearchPreview />
  }
}

export { WidgetPreview }
