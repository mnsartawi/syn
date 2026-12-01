"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import {
  ArrowDown,
  ArrowUp,
  Check,
  GripVertical,
  Move,
  Trash2,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react"

import { Avatar } from "@/components/ui/avatar"
import { AddWidgetDialog } from "@/components/widgets/add-widget-dialog"
import {
  defaultWidgetIds,
  widgetCatalog,
  widgetSpans,
  type WidgetId,
} from "@/components/widgets/catalog"
import { ClockWidget } from "@/components/widgets/clock-widget"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { Countdown } from "@/components/widgets/countdown-widget"
import { CustomWidget } from "@/components/widgets/custom-widget"
import { DiscoverWidget } from "@/components/widgets/discover-widget"
import { GithubWidget } from "@/components/widgets/github-widget"
import { HabitWidget } from "@/components/widgets/habit-widget"
import { InspirationWidget } from "@/components/widgets/inspiration-widget"
import { KanbanWidget } from "@/components/widgets/kanban-widget"
import { MarketWidget } from "@/components/widgets/market-widget"
import { NewsWidget } from "@/components/widgets/news-widget"
import { NotesWidget } from "@/components/widgets/notes-widget"
import { PhotoWidget } from "@/components/widgets/photo-widget"
import { PomodoroWidget } from "@/components/widgets/pomodoro-widget"
import { QuoteWidget } from "@/components/widgets/quote-widget"
import { SpeedWidget } from "@/components/widgets/speed-widget"
import { SearchWidget } from "@/components/widgets/search-widget"
import { ToDoWidget } from "@/components/widgets/todo-widget"
import { WorldClockWidget } from "@/components/widgets/world-clock-widget"
import { useNow } from "@/hooks/use-now"
import { cn } from "@/lib/utils"

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
})

function renderWidget(id: WidgetId) {
  switch (id) {
    case "clock":
      return <ClockWidget />
    case "custom":
      return <CustomWidget />
    case "countdown":
      return <Countdown />
    case "todo":
      return <ToDoWidget />
    case "notes":
      return <NotesWidget />
    case "pomodoro":
      return <PomodoroWidget />
    case "habits":
      return <HabitWidget />
    case "kanban":
      return <KanbanWidget />
    case "worldClock":
      return <WorldClockWidget />
    case "news":
      return <NewsWidget />
    case "market":
      return <MarketWidget />
    case "github":
      return <GithubWidget />
    case "speed":
      return <SpeedWidget />
    case "photo":
      return <PhotoWidget />
    case "quote":
      return <QuoteWidget />
    case "inspiration":
      return <InspirationWidget />
    case "discover":
      return <DiscoverWidget />
    case "search":
      return <SearchWidget />
  }
}

const WIDGETS_STORAGE_KEY = "syn:widgets:v2"
const WIDGET_LAYOUT_STORAGE_KEY = "syn:widget-layout:v1"
const widgetIds = new Set<string>(widgetCatalog.map((widget) => widget.id))

type WidgetPosition = { x: number; y: number }
type WidgetLayout = Partial<Record<WidgetId, WidgetPosition>>

function readWidgetLayout(value: unknown): WidgetLayout | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null
  }

  const layout: WidgetLayout = {}
  for (const [id, position] of Object.entries(value)) {
    if (
      widgetIds.has(id) &&
      typeof position === "object" &&
      position !== null &&
      "x" in position &&
      "y" in position &&
      typeof position.x === "number" &&
      Number.isFinite(position.x) &&
      typeof position.y === "number" &&
      Number.isFinite(position.y)
    ) {
      layout[id as WidgetId] = {
        x: Math.min(100, Math.max(0, position.x)),
        y: position.y,
      }
    }
  }

  return Object.keys(layout).length ? layout : null
}

function TodayHeading() {
  const now = useNow(60_000)
  if (!now) {
    return (
      <div className="min-w-0">
        <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-[2rem]">
          Welcome back, guest
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Here is your day at a glance
        </p>
      </div>
    )
  }

  const hour = now.getHours()
  const greeting =
    hour < 5
      ? "Still up"
      : hour < 12
        ? "Good morning"
        : hour < 18
          ? "Good afternoon"
          : "Good evening"

  return (
    <div className="min-w-0">
      <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-[2rem]">
        {greeting}, guest
      </h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        {dateFormatter.format(now)}
      </p>
    </div>
  )
}

function StartPage() {
  const [widgets, setWidgets] = useState<WidgetId[]>(defaultWidgetIds)
  const [widgetsReady, setWidgetsReady] = useState(false)
  const [widgetPickerOpen, setWidgetPickerOpen] = useState(false)
  const [contextWidgetId, setContextWidgetId] = useState<WidgetId | null>(null)
  const [rearranging, setRearranging] = useState(false)
  const [draggingWidget, setDraggingWidget] = useState<WidgetId | null>(null)
  const [frontWidgetId, setFrontWidgetId] = useState<WidgetId | null>(null)
  const [widgetLayout, setWidgetLayout] = useState<WidgetLayout | null>(null)
  const [draftLayout, setDraftLayout] = useState<WidgetLayout | null>(null)
  const [canvasHeight, setCanvasHeight] = useState(0)
  const [dragOffset, setDragOffset] = useState<{
    id: WidgetId
    pointerId: number
    x: number
    y: number
  } | null>(null)
  const dragMoved = useRef(false)
  const canvasRef = useRef<HTMLElement>(null)
  const widgetElements = useRef<Partial<Record<WidgetId, HTMLDivElement>>>({})
  const draftLayoutRef = useRef<WidgetLayout | null>(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(WIDGETS_STORAGE_KEY)
        if (stored) {
          const savedIds: unknown = JSON.parse(stored)
          if (Array.isArray(savedIds)) {
            setWidgets(
              savedIds.filter(
                (id): id is WidgetId =>
                  typeof id === "string" && widgetIds.has(id)
              )
            )
          }
        }

        const storedLayout = window.localStorage.getItem(
          WIDGET_LAYOUT_STORAGE_KEY
        )
        if (storedLayout) {
          setWidgetLayout(readWidgetLayout(JSON.parse(storedLayout)))
        }
      } catch {
        // Keep the default grid if saved widget preferences cannot be read.
      } finally {
        setWidgetsReady(true)
      }
    }, 0)

    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (widgetsReady) {
      window.localStorage.setItem(WIDGETS_STORAGE_KEY, JSON.stringify(widgets))
    }
  }, [widgets, widgetsReady])

  useEffect(() => {
    if (!widgetsReady) return
    if (widgetLayout) {
      window.localStorage.setItem(
        WIDGET_LAYOUT_STORAGE_KEY,
        JSON.stringify(widgetLayout)
      )
    } else {
      window.localStorage.removeItem(WIDGET_LAYOUT_STORAGE_KEY)
    }
  }, [widgetLayout, widgetsReady])

  useEffect(() => {
    if (!widgetLayout && !rearranging) return

    const updateCanvasHeight = () => {
      const height = widgets.reduce((bottom, id) => {
        const element = widgetElements.current[id]
        return element
          ? Math.max(bottom, element.offsetTop + element.offsetHeight)
          : bottom
      }, 0)
      setCanvasHeight(height + 16)
    }

    updateCanvasHeight()
    const observer = new ResizeObserver(updateCanvasHeight)
    for (const id of widgets) {
      const element = widgetElements.current[id]
      if (element) observer.observe(element)
    }

    return () => observer.disconnect()
  }, [widgetLayout, widgets, rearranging])

  function addWidget(id: WidgetId) {
    setWidgets((current) => (current.includes(id) ? current : [...current, id]))
    const activeLayout = draftLayoutRef.current ?? widgetLayout
    if (!activeLayout) return

    const canvas = canvasRef.current
    const bounds = canvas?.getBoundingClientRect()
    const canvasWidth = bounds?.width ?? window.innerWidth
    const rootFontSize = Number.parseFloat(
      window.getComputedStyle(document.documentElement).fontSize
    )
    const fullWidth = widgetSpans[id].includes("col-span-12")
    const itemWidth =
      id === "search"
        ? Math.min(canvasWidth, 44 * rootFontSize)
        : fullWidth
          ? Math.min(canvasWidth, 64 * rootFontSize)
          : Math.min(canvasWidth * 0.5 - 8, 32 * rootFontSize)
    const itemHeight = 360
    const maxX = Math.max(0, canvasWidth - itemWidth - 16)
    const xCandidates = [...new Set([Math.min(16, maxX), maxX / 2, maxX])]
    const viewportTop = bounds ? -bounds.top + 24 : 24
    const yCandidates = [0, 120, 240, 360].map((offset) => viewportTop + offset)
    const occupied = widgets.flatMap((widgetId) => {
      const element = widgetElements.current[widgetId]
      if (!element) return []
      return [
        {
          left: element.offsetLeft,
          top: element.offsetTop,
          right: element.offsetLeft + element.offsetWidth,
          bottom: element.offsetTop + element.offsetHeight,
        },
      ]
    })

    let x = xCandidates[1]
    let y = yCandidates[1]
    let foundOpenSpace = false
    for (const candidateY of yCandidates) {
      for (const candidateX of xCandidates) {
        const overlaps = occupied.some(
          (rect) =>
            candidateX < rect.right + 16 &&
            candidateX + itemWidth + 16 > rect.left &&
            candidateY < rect.bottom + 16 &&
            candidateY + itemHeight + 16 > rect.top
        )
        if (!overlaps) {
          x = candidateX
          y = candidateY
          foundOpenSpace = true
          break
        }
      }
      if (foundOpenSpace) break
    }

    const nextLayout = {
      ...activeLayout,
      [id]: { x: canvasWidth ? (x / canvasWidth) * 100 : 0, y },
    }
    draftLayoutRef.current = nextLayout
    if (rearranging) setDraftLayout(nextLayout)
    else setWidgetLayout(nextLayout)
    setCanvasHeight((height) => Math.max(height, y + itemHeight + 16))
  }

  function removeWidget(id: WidgetId) {
    setWidgets((current) => current.filter((widgetId) => widgetId !== id))
    setWidgetLayout((current) => {
      if (!current || !current[id]) return current
      const next = { ...current }
      delete next[id]
      return Object.keys(next).length ? next : null
    })
  }

  function moveWidget(id: WidgetId, offset: -1 | 1) {
    setWidgets((current) => {
      const hasSearch = current.includes("search")
      const ordered = current.filter((widgetId) => widgetId !== "search")
      const index = ordered.indexOf(id)
      const targetIndex = index + offset
      if (index < 0 || targetIndex < 0 || targetIndex >= ordered.length) {
        return current
      }

      const next = [...ordered]
      ;[next[index], next[targetIndex]] = [next[targetIndex], next[index]]
      return hasSearch ? [...next, "search"] : next
    })
  }

  function startRearranging() {
    const canvas = canvasRef.current
    if (!canvas) return

    const bounds = canvas.getBoundingClientRect()
    const initialLayout: WidgetLayout = { ...(widgetLayout ?? {}) }
    const searchWidth = Math.min(
      window.innerWidth,
      44 *
        Number.parseFloat(
          window.getComputedStyle(document.documentElement).fontSize
        )
    )

    const layoutWidgets = widgets
    for (const id of layoutWidgets) {
      if (initialLayout[id]) continue
      const element = widgetElements.current[id]
      if (!element) continue
      const rect = element.getBoundingClientRect()
      initialLayout[id] = {
        x: Math.max(
          0,
          ((rect.left +
            rect.width / 2 -
            (id === "search" ? searchWidth / 2 : 0)) /
            window.innerWidth) *
            100
        ),
        y: rect.top - bounds.top,
      }
    }

    const maxBottom = layoutWidgets.reduce((bottom, id) => {
      const position = initialLayout[id]
      const element = widgetElements.current[id]
      return position && element
        ? Math.max(bottom, position.y + element.offsetHeight)
        : bottom
    }, bounds.height)

    draftLayoutRef.current = initialLayout
    setDraftLayout(initialLayout)
    setCanvasHeight(maxBottom + 16)
    setRearranging(true)
  }

  function finishRearranging() {
    setRearranging(false)
    setDraggingWidget(null)
    setDragOffset(null)
    draftLayoutRef.current = null
    setDraftLayout(null)
  }

  function resetWidgetLayout() {
    setWidgetLayout(null)
    setDraftLayout(null)
    draftLayoutRef.current = null
    setRearranging(false)
    setDraggingWidget(null)
  }

  function moveFreeWidget(id: WidgetId, x: number, y: number) {
    const canvasWidth = canvasRef.current?.clientWidth ?? 0
    const elementWidth = widgetElements.current[id]?.offsetWidth ?? canvasWidth
    const maxX =
      canvasWidth === 0 ? 0 : ((canvasWidth - elementWidth) / canvasWidth) * 100
    const next = {
      ...(draftLayoutRef.current ?? widgetLayout ?? {}),
      [id]: { x: Math.max(0, Math.min(100, Math.min(maxX, x))), y },
    }
    draftLayoutRef.current = next
    setDraftLayout(next)
  }

  function handleWidgetPointerMove(
    event: ReactPointerEvent<HTMLButtonElement>
  ) {
    if (!dragOffset || event.pointerId !== dragOffset.pointerId) return
    const canvas = canvasRef.current
    const element = widgetElements.current[dragOffset.id]
    if (!canvas || !element) return

    const bounds = canvas.getBoundingClientRect()
    const maxX = Math.max(0, bounds.width - element.offsetWidth)
    const x = Math.max(
      0,
      Math.min(maxX, event.clientX - bounds.left - dragOffset.x)
    )
    const y = event.clientY - bounds.top - dragOffset.y
    dragMoved.current = true
    moveFreeWidget(dragOffset.id, (x / bounds.width) * 100, y)
    setCanvasHeight((current) =>
      Math.max(current, y + element.offsetHeight + 16)
    )
  }

  function finishWidgetDrag() {
    if (dragMoved.current && draftLayoutRef.current) {
      setWidgetLayout(draftLayoutRef.current)
    }
    dragMoved.current = false
    setDraggingWidget(null)
    setDragOffset(null)
  }

  function resetFreeLayout() {
    resetWidgetLayout()
    setCanvasHeight(0)
  }

  const freeLayoutActive = Boolean(widgetLayout || rearranging)
  const activeLayout = rearranging ? draftLayout : widgetLayout
  const searchEnabled = widgetsReady && widgets.includes("search")
  const searchInCanvas =
    searchEnabled && Boolean(rearranging || widgetLayout?.search)
  const dashboardWidgets = widgetsReady
    ? widgets.filter((id) => id !== "search" || searchInCanvas)
    : []
  const contextWidget = contextWidgetId
    ? widgetCatalog.find((widget) => widget.id === contextWidgetId)
    : undefined
  const ContextWidgetIcon = contextWidget?.icon
  const contextWidgetIndex = contextWidgetId
    ? dashboardWidgets.indexOf(contextWidgetId)
    : -1

  return (
    <ContextMenu>
      <ContextMenuTrigger
        className="block min-h-screen"
        onContextMenu={(event) => {
          const target = event.target
          const widgetId =
            target instanceof Element
              ? target.closest<HTMLElement>("[data-widget-id]")?.dataset
                  .widgetId
              : undefined
          setContextWidgetId(widgets.find((id) => id === widgetId) ?? null)
        }}
      >
        <main className="relative min-h-screen overflow-hidden bg-background font-sans text-foreground">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[min(64rem,140vw)] -translate-x-1/2 rounded-full bg-foreground/[0.025] blur-3xl"
          />

          <div className="relative mx-auto flex w-full max-w-5xl flex-col px-6 pt-12 pb-24 sm:pt-16 lg:pt-20">
            <header className="flex flex-wrap items-center justify-between gap-5">
              <div className="flex min-w-0 items-center gap-3.5">
                <Avatar
                  size="md"
                  className="bg-zinc-900 shadow-sm ring-1 ring-foreground/10"
                >
                  <Avatar.Image
                    src="/syn.png"
                    alt=""
                    fit="contain"
                    className="scale-[1.9]"
                  />
                </Avatar>
                <TodayHeading />
              </div>

              <div className="ml-auto flex items-center gap-2">
                <AddWidgetDialog
                  activeWidgetIds={widgets}
                  onAdd={addWidget}
                  onRemove={removeWidget}
                  open={widgetPickerOpen}
                  onOpenChange={setWidgetPickerOpen}
                />
              </div>
            </header>

            {searchEnabled ? (
              <div className="pointer-events-none relative flex min-h-[calc(100svh-7rem)] w-full items-center justify-center sm:min-h-[calc(100svh-8rem)] lg:min-h-[calc(100svh-9rem)]">
                <div className="mx-auto w-full max-w-5xl">
                  {!searchInCanvas ? (
                    <div
                      ref={(element) => {
                        widgetElements.current.search = element ?? undefined
                      }}
                      data-widget-id="search"
                    >
                      <div className="block min-w-0">
                        {renderWidget("search")}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            <section
              ref={canvasRef}
              aria-label="Widgets"
              className={cn(
                "mt-5 items-start gap-4",
                freeLayoutActive
                  ? "widget-free-canvas"
                  : "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12"
              )}
              style={
                freeLayoutActive
                  ? ({
                      "--widget-canvas-height": `${canvasHeight}px`,
                    } as CSSProperties)
                  : undefined
              }
            >
              <AnimatePresence mode="popLayout" initial={false}>
                {dashboardWidgets.map((id) => {
                  const definition = widgetCatalog.find(
                    (widget) => widget.id === id
                  )
                  const position = activeLayout?.[id] ?? {
                    x: 0,
                    y: canvasHeight + 16,
                  }
                  const wideWidget = widgetSpans[id].includes("col-span-12")

                  return (
                    <motion.div
                      key={id}
                      data-widget-id={id}
                      onPointerEnter={() => {
                        if (freeLayoutActive) setFrontWidgetId(id)
                      }}
                      ref={(element) => {
                        widgetElements.current[id] = element ?? undefined
                      }}
                      layout={!reduceMotion && !freeLayoutActive}
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, y: 12, scale: 0.985 }
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={
                        reduceMotion ? undefined : { opacity: 0, scale: 0.98 }
                      }
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
                      }
                      className={cn(
                        "relative min-w-0 transition-opacity",
                        !freeLayoutActive && widgetSpans[id],
                        freeLayoutActive && "widget-free-item",
                        freeLayoutActive &&
                          id === "search" &&
                          "widget-free-item-search pointer-events-none",
                        freeLayoutActive && id === "search" && "z-20",
                        freeLayoutActive &&
                          wideWidget &&
                          "widget-free-item-full",
                        rearranging &&
                          "rounded-xl outline outline-2 outline-primary/30 outline-dashed",
                        draggingWidget === id && id !== "search" && "opacity-40"
                      )}
                      style={
                        freeLayoutActive
                          ? ({
                              "--widget-x": `${position.x}%`,
                              "--widget-y": `${position.y}px`,
                              zIndex:
                                id === draggingWidget
                                  ? 50
                                  : id === "search"
                                    ? 40
                                    : id === frontWidgetId
                                      ? 30
                                      : 0,
                            } as CSSProperties)
                          : undefined
                      }
                    >
                      {rearranging ? (
                        <button
                          type="button"
                          onPointerDown={(event) => {
                            const element = widgetElements.current[id]
                            if (!element || !canvasRef.current) return
                            event.preventDefault()
                            event.currentTarget.setPointerCapture(
                              event.pointerId
                            )
                            const rect = element.getBoundingClientRect()
                            dragMoved.current = false
                            setDraggingWidget(id)
                            setDragOffset({
                              id,
                              pointerId: event.pointerId,
                              x: event.clientX - rect.left,
                              y: event.clientY - rect.top,
                            })
                          }}
                          onPointerMove={handleWidgetPointerMove}
                          onPointerUp={finishWidgetDrag}
                          onPointerCancel={finishWidgetDrag}
                          onKeyDown={(event) => {
                            const currentPosition =
                              draftLayoutRef.current?.[id] ??
                              widgetLayout?.[id] ??
                              position
                            let nextX = currentPosition.x
                            let nextY = currentPosition.y
                            if (
                              event.key === "ArrowUp" ||
                              event.key === "ArrowLeft"
                            ) {
                              event.preventDefault()
                              if (event.key === "ArrowUp") nextY -= 24
                              else nextX -= 2
                            } else if (
                              event.key === "ArrowDown" ||
                              event.key === "ArrowRight"
                            ) {
                              event.preventDefault()
                              if (event.key === "ArrowDown") nextY += 24
                              else nextX += 2
                            } else {
                              return
                            }
                            moveFreeWidget(id, nextX, nextY)
                            if (draftLayoutRef.current)
                              setWidgetLayout(draftLayoutRef.current)
                            const element = widgetElements.current[id]
                            if (element) {
                              setCanvasHeight((height) =>
                                Math.max(
                                  height,
                                  nextY + element.offsetHeight + 16
                                )
                              )
                            }
                          }}
                          title={`Drag ${definition?.name ?? "widget"} anywhere to rearrange`}
                          aria-label={`Move ${definition?.name ?? "widget"}. Use arrow keys to reposition.`}
                          className="pointer-events-auto absolute -top-2 right-2 z-20 hidden size-7 cursor-grab touch-none items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm active:cursor-grabbing md:flex"
                        >
                          <GripVertical className="size-4" />
                        </button>
                      ) : null}
                      <div className="block min-w-0">{renderWidget(id)}</div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </section>
            {rearranging ? (
              <div className="fixed right-5 bottom-5 z-40 flex items-center gap-3 rounded-xl border border-border bg-popover/95 px-3 py-2 text-sm text-popover-foreground shadow-lg backdrop-blur-sm">
                <span className="text-muted-foreground">
                  <span className="hidden md:inline">
                    Drag widgets anywhere to position them
                  </span>
                  <span className="md:hidden">
                    Free positioning works on larger screens
                  </span>
                </span>
                {widgetLayout ? (
                  <button
                    type="button"
                    onClick={resetFreeLayout}
                    className="h-8 rounded-lg px-2.5 font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    Use grid
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={finishRearranging}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  <Check className="size-4" />
                  Done
                </button>
              </div>
            ) : null}
          </div>
        </main>
      </ContextMenuTrigger>
      <ContextMenuContent>
        {contextWidgetId ? (
          <>
            <ContextMenuGroup>
              <ContextMenuLabel className="flex items-center gap-2">
                {ContextWidgetIcon ? (
                  <ContextWidgetIcon className="size-4" aria-hidden="true" />
                ) : null}
                {contextWidget?.name ?? "Widget"}
              </ContextMenuLabel>
            </ContextMenuGroup>
            <ContextMenuSeparator />
            {!freeLayoutActive ? (
              <>
                <ContextMenuItem
                  disabled={contextWidgetIndex <= 0}
                  onClick={() => moveWidget(contextWidgetId, -1)}
                >
                  <ArrowUp />
                  Move up
                </ContextMenuItem>
                <ContextMenuItem
                  disabled={
                    contextWidgetIndex < 0 ||
                    contextWidgetIndex >= dashboardWidgets.length - 1
                  }
                  onClick={() => moveWidget(contextWidgetId, 1)}
                >
                  <ArrowDown />
                  Move down
                </ContextMenuItem>
              </>
            ) : null}
            <ContextMenuSeparator />
            <ContextMenuItem
              variant="destructive"
              onClick={() => removeWidget(contextWidgetId)}
            >
              <Trash2 />
              Remove widget
            </ContextMenuItem>
          </>
        ) : (
          <>
            <ContextMenuGroup>
              <ContextMenuLabel className="flex items-center gap-2">
                <Move className="size-4" aria-hidden="true" />
                Dashboard
              </ContextMenuLabel>
            </ContextMenuGroup>
            <ContextMenuSeparator />
            <ContextMenuItem
              onClick={() =>
                rearranging ? finishRearranging() : startRearranging()
              }
            >
              <GripVertical />
              {rearranging ? "Finish rearranging" : "Rearrange widgets"}
            </ContextMenuItem>
            {widgetLayout ? (
              <ContextMenuItem onClick={resetFreeLayout}>
                <Move />
                Use grid layout
              </ContextMenuItem>
            ) : null}
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  )
}

export { StartPage }
