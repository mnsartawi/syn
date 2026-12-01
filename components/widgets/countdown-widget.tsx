"use client"

import { AnimatePresence, motion } from "framer-motion"
import { Check, Pencil, Timer, X } from "lucide-react"
import { useEffect, useState } from "react"
import type { KeyboardEvent } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

import { WidgetCard, WidgetHeader } from "./widget-card"

const STORAGE_KEY = "syn:countdown-widget"

const UNITS = [
  { key: "days", label: "days", ms: 86_400_000 },
  { key: "hours", label: "hours", ms: 3_600_000 },
  { key: "minutes", label: "minutes", ms: 60_000 },
  { key: "seconds", label: "seconds", ms: 1_000 },
] as const

type UnitKey = (typeof UNITS)[number]["key"]
type TimeLeft = Record<UnitKey, number>
type Draft = { title: string } & Record<UnitKey, string>
type CountdownData = { title: string; target: number }

const defaultData: CountdownData = {
  title: "Countdown",
  target: new Date("2026-11-26T00:00:00").getTime(),
}

function readData(value: string | null): CountdownData {
  if (!value) return defaultData

  try {
    const parsed: unknown = JSON.parse(value)
    if (typeof parsed !== "object" || parsed === null) return defaultData

    const { title, target } = parsed as Partial<CountdownData>
    if (typeof title !== "string" || typeof target !== "number")
      return defaultData

    return { title, target }
  } catch {
    return defaultData
  }
}

function getTimeLeft(target: number, now: number): TimeLeft {
  const diff = Math.max(0, target - now)

  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    minutes: Math.floor((diff / 60_000) % 60),
    seconds: Math.floor((diff / 1_000) % 60),
  }
}

function toNumber(value: string) {
  const parsed = Math.floor(Number(value))
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

function Digit({ value }: { value: number }) {
  return (
    <span className="relative inline-flex h-[1.1em] overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: "-100%", opacity: 0, filter: "blur(4px)" }}
          animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "100%", opacity: 0, filter: "blur(4px)" }}
          transition={{ type: "spring", stiffness: 380, damping: 36 }}
          className="inline-block tabular-nums"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

function Separator() {
  return (
    <div className="flex flex-col gap-2 self-start pt-3 sm:pt-4">
      <span className="size-1.5 rounded-full bg-muted-foreground/30 sm:size-2" />
      <span className="size-1.5 rounded-full bg-muted-foreground/30 sm:size-2" />
    </div>
  )
}

function Countdown() {
  const [data, setData] = useState(defaultData)
  const [now, setNow] = useState<number | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [hydrated, setHydrated] = useState(false)

  const editing = draft !== null

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setData(readData(window.localStorage.getItem(STORAGE_KEY)))
      setHydrated(true)
    }, 0)

    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (hydrated) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    }
  }, [data, hydrated])

  useEffect(() => {
    if (!hydrated || editing) return

    const tick = () => setNow(Date.now())
    const first = window.setTimeout(tick, 0)
    const interval = window.setInterval(tick, 1000)

    return () => {
      window.clearTimeout(first)
      window.clearInterval(interval)
    }
  }, [hydrated, editing])

  const timeLeft = now === null ? null : getTimeLeft(data.target, now)

  function startEditing() {
    const current = timeLeft ?? { days: 0, hours: 0, minutes: 0, seconds: 0 }

    setDraft({
      title: data.title,
      days: String(current.days),
      hours: String(current.hours),
      minutes: String(current.minutes),
      seconds: String(current.seconds),
    })
  }

  function cancelEditing() {
    setDraft(null)
  }

  function saveEditing() {
    if (!draft) return

    const duration = UNITS.reduce(
      (total, { key, ms }) => total + toNumber(draft[key]) * ms,
      0
    )

    setData({
      title: draft.title.trim() || defaultData.title,
      target: Date.now() + duration,
    })
    setDraft(null)
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter") saveEditing()
    if (event.key === "Escape") cancelEditing()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <WidgetCard className="gap-6 py-5">
        <WidgetHeader
          icon={Timer}
          title={
            draft ? (
              <Input
                autoFocus
                value={draft.title}
                onChange={(event) =>
                  setDraft({ ...draft, title: event.target.value })
                }
                onKeyDown={handleKeyDown}
                maxLength={32}
                placeholder="Countdown title"
                aria-label="Countdown title"
                className="h-7 w-44 border-0 bg-muted/40 px-2.5 text-sm font-medium shadow-none focus-visible:ring-2 focus-visible:ring-ring/25 md:text-sm"
              />
            ) : (
              data.title
            )
          }
          action={
            editing ? (
              <div className="flex items-center gap-1">
                <Button
                  size="icon-xs"
                  variant="ghost"
                  className="text-muted-foreground"
                  onClick={cancelEditing}
                  aria-label="Cancel editing"
                >
                  <X />
                </Button>
                <Button
                  size="icon-xs"
                  onClick={saveEditing}
                  aria-label="Save countdown"
                >
                  <Check />
                </Button>
              </div>
            ) : (
              <Button
                size="icon-xs"
                variant="ghost"
                className="text-muted-foreground"
                onClick={startEditing}
                aria-label="Edit countdown"
              >
                <Pencil />
              </Button>
            )
          }
        />

        <div className="flex flex-1 items-center justify-center gap-3 px-(--card-spacing) pb-1 sm:gap-6">
          {UNITS.map(({ key, label }, index) => (
            <div key={key} className="flex items-start gap-3 sm:gap-6">
              <div className="flex min-w-12 flex-col items-center gap-1.5 sm:min-w-16">
                {draft ? (
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={draft[key]}
                    onChange={(event) =>
                      setDraft({ ...draft, [key]: event.target.value })
                    }
                    onKeyDown={handleKeyDown}
                    aria-label={`Countdown ${label}`}
                    className="h-auto w-14 [appearance:textfield] rounded-xl border-0 bg-muted/40 px-0 py-2 text-center text-3xl font-medium tracking-tight tabular-nums shadow-none focus-visible:ring-2 focus-visible:ring-ring/25 sm:w-[4.5rem] md:text-4xl [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                ) : (
                  <div className="text-4xl leading-none font-medium tracking-tight text-foreground sm:text-6xl">
                    {timeLeft ? (
                      <Digit value={timeLeft[key]} />
                    ) : (
                      <span>&nbsp;</span>
                    )}
                  </div>
                )}
                <span className="text-xs text-muted-foreground sm:text-sm">
                  {label}
                </span>
              </div>
              {index < UNITS.length - 1 && <Separator />}
            </div>
          ))}
        </div>
      </WidgetCard>
    </motion.div>
  )
}

export { Countdown }
