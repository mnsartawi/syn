import { Check, Plus, Search, X } from "lucide-react"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

import { widgetCatalog, type WidgetId, type WidgetDefinition } from "./catalog"
import { WidgetPreview } from "./widget-preview"

type WidgetCategory =
  "productivity" | "time" | "updates" | "inspiration" | "personal"

const categories: { id: WidgetCategory; label: string }[] = [
  { id: "productivity", label: "Productivity" },
  { id: "time", label: "Time" },
  { id: "updates", label: "Live updates" },
  { id: "inspiration", label: "Inspiration" },
  { id: "personal", label: "Personal" },
]

const widgetCategories: Record<WidgetId, WidgetCategory> = {
  clock: "time",
  custom: "personal",
  countdown: "time",
  todo: "productivity",
  notes: "personal",
  pomodoro: "productivity",
  habits: "productivity",
  kanban: "productivity",
  worldClock: "time",
  news: "updates",
  market: "updates",
  github: "updates",
  speed: "updates",
  photo: "inspiration",
  quote: "inspiration",
  inspiration: "inspiration",
  discover: "inspiration",
  search: "productivity",
}

const quickAdd: { id: WidgetId }[] = [
  { id: "search" },
  { id: "todo" },
  { id: "notes" },
  { id: "pomodoro" },
  { id: "news" },
  { id: "market" },
]

function QuickAddButton({
  widget,
  added,
  onToggle,
}: {
  widget: WidgetDefinition
  added: boolean
  onToggle: () => void
}) {
  const Icon = widget.icon

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={added}
      aria-label={`${added ? "Remove" : "Add"} ${widget.name} widget`}
      className="group/quick flex w-16 flex-col items-center gap-1.5 rounded-xl focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <span
        className={cn(
          "relative flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground transition-transform duration-200 group-hover/quick:-translate-y-0.5 group-active/quick:translate-y-0"
        )}
      >
        <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
        {added ? (
          <span className="absolute -right-0.5 -bottom-0.5 flex size-4 items-center justify-center rounded-full bg-foreground text-background ring-2 ring-popover">
            <Check className="size-2.5" strokeWidth={3} aria-hidden="true" />
          </span>
        ) : null}
      </span>
      <span className="text-center text-[0.68rem] leading-tight font-medium">
        {widget.name}
      </span>
    </button>
  )
}

function WidgetTile({
  widget,
  added,
  onToggle,
}: {
  widget: WidgetDefinition
  added: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={added}
      aria-label={`${added ? "Remove" : "Add"} ${widget.name} widget`}
      className="group/tile flex min-w-0 flex-col gap-2 rounded-2xl text-left focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-4 focus-visible:ring-offset-popover focus-visible:outline-none"
    >
      <div
        className={cn(
          "relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-2xl border p-3 transition-colors duration-200",
          added
            ? "border-foreground/15 bg-muted/55"
            : "border-transparent bg-muted/35 group-hover/tile:bg-muted/55"
        )}
      >
        <div className="h-full w-[84%] max-w-40 transition-transform duration-300 ease-out group-hover/tile:-translate-y-0.5 group-hover/tile:scale-[1.02] motion-reduce:transition-none">
          <WidgetPreview id={widget.id} />
        </div>

        <span
          className={cn(
            "absolute right-2 bottom-2 flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[0.6rem] font-medium shadow-sm",
            added
              ? "bg-foreground text-background"
              : "bg-background/95 text-foreground ring-1 ring-border/50"
          )}
        >
          {added ? (
            <Check className="size-2.5" strokeWidth={2.5} aria-hidden="true" />
          ) : (
            <Plus className="size-2.5" strokeWidth={2.5} aria-hidden="true" />
          )}
          {added ? "Added" : "Add"}
        </span>
      </div>

      <div className="min-w-0 px-0.5">
        <p className="truncate text-sm font-medium tracking-tight">
          {widget.name}
        </p>
        <p className="mt-0.5 line-clamp-1 text-[0.68rem] text-muted-foreground">
          {widget.description}
        </p>
      </div>
    </button>
  )
}

function WidgetGrid({
  widgets,
  activeWidgetIds,
  onToggle,
  className,
}: {
  widgets: WidgetDefinition[]
  activeWidgetIds: WidgetId[]
  onToggle: (id: WidgetId) => void
  className?: string
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-4 lg:grid-cols-3",
        className
      )}
    >
      {widgets.map((widget) => (
        <WidgetTile
          key={widget.id}
          widget={widget}
          added={activeWidgetIds.includes(widget.id)}
          onToggle={() => onToggle(widget.id)}
        />
      ))}
    </div>
  )
}

function AddWidgetDialog({
  activeWidgetIds,
  onAdd,
  onRemove,
  open,
  onOpenChange,
}: {
  activeWidgetIds: WidgetId[]
  onAdd: (id: WidgetId) => void
  onRemove: (id: WidgetId) => void
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [query, setQuery] = useState("")

  function toggleWidget(id: WidgetId) {
    if (activeWidgetIds.includes(id)) {
      onRemove(id)
    } else {
      onAdd(id)
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    onOpenChange?.(nextOpen)
    if (nextOpen) setQuery("")
  }

  useEffect(() => {
    if (open) {
      setQuery("")
    }
  }, [open])

  const normalizedQuery = query.trim().toLowerCase()
  const isSearching = normalizedQuery.length > 0
  const searchResults = isSearching
    ? widgetCatalog.filter((widget) => {
        const categoryLabel =
          categories.find((item) => item.id === widgetCategories[widget.id])
            ?.label ?? ""

        return `${widget.name} ${widget.description} ${categoryLabel}`
          .toLowerCase()
          .includes(normalizedQuery)
      })
    : []
  const frequentlyUsedIds: WidgetId[] = ["clock", "todo", "notes"]
  const frequentlyUsed = widgetCatalog.filter((widget) =>
    frequentlyUsedIds.includes(widget.id)
  )

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="outline" />}>
        <Plus />
        Add widget
      </DialogTrigger>

      <DialogContent className="grid h-[min(42rem,calc(100dvh_-_2rem))] w-[min(68rem,calc(100vw_-_2rem))] max-w-none grid-rows-[minmax(0,1fr)] gap-0 overflow-hidden rounded-[1.35rem] p-0 shadow-2xl duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-w-none data-open:duration-300 data-open:zoom-in-[0.97] data-closed:duration-200 data-closed:zoom-out-[0.985]">
        <div className="flex min-h-0 min-w-0 flex-col">
          <div className="relative flex-none px-6 pt-5 pr-16 sm:px-8 sm:pt-6 sm:pr-16">
            <DialogTitle className="sr-only">Add a widget</DialogTitle>
            <DialogDescription className="sr-only">
              Search for a widget, or browse the featured collections. Select a
              card to add or remove it from your page.
            </DialogDescription>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.8}
                aria-hidden="true"
              />
              <Input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="What would you like to add?"
                aria-label="Search widgets"
                className="h-11 rounded-xl border-input bg-transparent pr-9 pl-10 text-sm shadow-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          <div
            data-lenis-prevent=""
            className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-6 sm:px-8 sm:py-7 lg:px-10"
          >
            {isSearching ? (
              <section aria-labelledby="search-results-heading">
                <div className="mb-4">
                  <h3
                    id="search-results-heading"
                    className="text-base font-semibold tracking-tight"
                  >
                    Search results
                  </h3>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {searchResults.length}{" "}
                    {searchResults.length === 1 ? "widget" : "widgets"} for “
                    {query.trim()}”
                  </p>
                </div>

                {searchResults.length > 0 ? (
                  <WidgetGrid
                    widgets={searchResults}
                    activeWidgetIds={activeWidgetIds}
                    onToggle={toggleWidget}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-16 text-center">
                    <Search
                      className="size-6 text-muted-foreground/50"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <p className="mt-3 text-sm font-medium">No widgets found</p>
                    <p className="mt-1 max-w-56 text-xs leading-relaxed text-muted-foreground">
                      Try another word or widget type.
                    </p>
                  </div>
                )}
              </section>
            ) : (
              <>
                <section aria-labelledby="quick-add-heading">
                  <div className="mb-3 flex items-end justify-between gap-3">
                    <h3
                      id="quick-add-heading"
                      className="text-base font-semibold tracking-tight"
                    >
                      Quick actions
                    </h3>
                    <p className="hidden text-[0.65rem] text-muted-foreground sm:block">
                      One click to add
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-4">
                    {quickAdd.map((item) => {
                      const widget = widgetCatalog.find(
                        (entry) => entry.id === item.id
                      )
                      if (!widget) return null

                      return (
                        <QuickAddButton
                          key={item.id}
                          widget={widget}
                          added={activeWidgetIds.includes(item.id)}
                          onToggle={() => toggleWidget(item.id)}
                        />
                      )
                    })}
                  </div>
                </section>

                <section
                  className="mt-8"
                  aria-labelledby="frequently-used-heading"
                >
                  <div className="mb-3 flex items-end justify-between gap-3">
                    <h3
                      id="frequently-used-heading"
                      className="text-base font-semibold tracking-tight"
                    >
                      Frequently used
                    </h3>
                    <p className="hidden text-[0.65rem] text-muted-foreground sm:block">
                      Popular widgets
                    </p>
                  </div>
                  <WidgetGrid
                    widgets={frequentlyUsed}
                    activeWidgetIds={activeWidgetIds}
                    onToggle={toggleWidget}
                    className="grid-cols-2 gap-x-3 sm:grid-cols-3 sm:gap-x-4"
                  />
                </section>

                <section
                  className="mt-8"
                  aria-labelledby="popular-widgets-heading"
                >
                  <div className="mb-3 flex items-end justify-between gap-3">
                    <h3
                      id="popular-widgets-heading"
                      className="text-base font-semibold tracking-tight"
                    >
                      Popular on Syn
                    </h3>
                    <p className="hidden text-[0.65rem] text-muted-foreground sm:block">
                      {widgetCatalog.slice(0, 8).length} picks
                    </p>
                  </div>

                  <WidgetGrid
                    widgets={widgetCatalog.slice(0, 8)}
                    activeWidgetIds={activeWidgetIds}
                    onToggle={toggleWidget}
                    className="auto-cols-[12rem] grid-flow-col grid-cols-none gap-x-3 overflow-x-auto pb-3 sm:auto-cols-[13rem] sm:gap-x-4 lg:grid-cols-none"
                  />
                </section>

                <section className="mt-8" aria-labelledby="all-widgets-heading">
                  <div className="mb-3 flex items-end justify-between gap-3">
                    <h3 className="text-base font-semibold tracking-tight">
                      Browse all widgets
                    </h3>
                    <p className="text-[0.65rem] text-muted-foreground">
                      {widgetCatalog.length} widgets
                    </p>
                  </div>
                  <WidgetGrid
                    widgets={widgetCatalog.slice(8)}
                    activeWidgetIds={activeWidgetIds}
                    onToggle={toggleWidget}
                  />
                </section>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export { AddWidgetDialog }
