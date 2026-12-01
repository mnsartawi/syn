"use client"

import {
  Check,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  TimerReset,
  X,
} from "lucide-react"
import { useEffect, useState } from "react"
import type { FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { usePersistentState } from "@/hooks/use-persistent-state"
import { clampNumber, isRecord } from "@/lib/widget-helpers"

import { WidgetCard, WidgetHeader } from "./widget-card"
import { WidgetTabs } from "./widget-ui"

const STORAGE_KEY = "syn:pomodoro-widget"

const modes = [
  { value: "focus", label: "Focus" },
  { value: "short", label: "Short break" },
  { value: "long", label: "Long break" },
] as const

type Mode = (typeof modes)[number]["value"]

type Settings = Record<Mode, number>

type PomodoroState = {
  settings: Settings
  mode: Mode
  remaining: number
  endsAt: number | null
  running: boolean
  sessions: number
}

const modeLabels: Record<Mode, string> = {
  focus: "Focus session",
  short: "Short break",
  long: "Long break",
}

const defaultSettings: Settings = { focus: 25, short: 5, long: 15 }

const defaultState: PomodoroState = {
  settings: defaultSettings,
  mode: "focus",
  remaining: defaultSettings.focus * 60,
  endsAt: null,
  running: false,
  sessions: 0,
}

function isMode(value: unknown): value is Mode {
  return modes.some((mode) => mode.value === value)
}

function readMinutes(value: unknown, fallback: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback
  return clampNumber(Math.round(value), 1, 180)
}

function readPomodoroState(value: unknown): PomodoroState | null {
  if (!isRecord(value)) return null

  const storedSettings = isRecord(value.settings) ? value.settings : {}
  const settings: Settings = {
    focus: readMinutes(storedSettings.focus, defaultSettings.focus),
    short: readMinutes(storedSettings.short, defaultSettings.short),
    long: readMinutes(storedSettings.long, defaultSettings.long),
  }

  const mode = isMode(value.mode) ? value.mode : "focus"
  const storedEndsAt =
    typeof value.endsAt === "number" && Number.isFinite(value.endsAt)
      ? value.endsAt
      : null
  const running = value.running === true && storedEndsAt !== null
  let remaining =
    typeof value.remaining === "number" && Number.isFinite(value.remaining)
      ? Math.max(0, Math.round(value.remaining))
      : settings[mode] * 60

  if (running && storedEndsAt !== null) {
    remaining = Math.max(0, Math.ceil((storedEndsAt - Date.now()) / 1000))
  }

  const storeRunning = running && remaining > 0

  return {
    settings,
    mode,
    remaining,
    endsAt: storeRunning ? storedEndsAt : null,
    running: storeRunning,
    sessions:
      typeof value.sessions === "number" && Number.isFinite(value.sessions)
        ? Math.max(0, Math.round(value.sessions))
        : 0,
  }
}

function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
}

function PomodoroWidget() {
  const [state, setState] = usePersistentState(
    STORAGE_KEY,
    defaultState,
    readPomodoroState
  )
  const [now, setNow] = useState<number | null>(null)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Record<Mode, string>>({
    focus: String(defaultSettings.focus),
    short: String(defaultSettings.short),
    long: String(defaultSettings.long),
  })

  useEffect(() => {
    if (!state.running) return

    const tick = () => setNow(Date.now())
    const initial = window.setTimeout(tick, 0)
    const interval = window.setInterval(tick, 500)

    return () => {
      window.clearTimeout(initial)
      window.clearInterval(interval)
    }
  }, [state.running])

  useEffect(() => {
    if (
      !state.running ||
      state.endsAt === null ||
      now === null ||
      now < state.endsAt
    ) {
      return
    }

    setState((current) => {
      if (!current.running || current.endsAt === null) return current

      const sessions =
        current.mode === "focus" ? current.sessions + 1 : current.sessions
      const nextMode: Mode =
        current.mode === "focus"
          ? sessions % 4 === 0
            ? "long"
            : "short"
          : "focus"

      return {
        ...current,
        sessions,
        mode: nextMode,
        remaining: current.settings[nextMode] * 60,
        endsAt: null,
        running: false,
      }
    })
  }, [now, setState, state.endsAt, state.running])

  const totalSeconds = state.settings[state.mode] * 60
  const remaining =
    state.running && state.endsAt !== null && now !== null
      ? Math.max(0, Math.ceil((state.endsAt - now) / 1000))
      : state.remaining
  const progress =
    totalSeconds > 0
      ? Math.min(
          100,
          Math.max(0, ((totalSeconds - remaining) / totalSeconds) * 100)
        )
      : 0
  const paused = !state.running && remaining > 0 && remaining < totalSeconds
  const complete = remaining === 0

  function toggleTimer() {
    setState((current) => {
      if (current.running) {
        const nextRemaining = current.endsAt
          ? Math.max(0, Math.ceil((current.endsAt - Date.now()) / 1000))
          : current.remaining

        return {
          ...current,
          running: false,
          endsAt: null,
          remaining: nextRemaining,
        }
      }

      const nextRemaining =
        current.remaining > 0
          ? current.remaining
          : current.settings[current.mode] * 60

      return {
        ...current,
        running: true,
        endsAt: Date.now() + nextRemaining * 1000,
        remaining: nextRemaining,
      }
    })
  }

  function resetTimer() {
    setState((current) => ({
      ...current,
      running: false,
      endsAt: null,
      remaining: current.settings[current.mode] * 60,
    }))
  }

  function selectMode(mode: Mode) {
    if (mode === state.mode) return

    setState((current) => ({
      ...current,
      mode,
      running: false,
      endsAt: null,
      remaining: current.settings[mode] * 60,
    }))
  }

  function startEditing() {
    setDraft({
      focus: String(state.settings.focus),
      short: String(state.settings.short),
      long: String(state.settings.long),
    })
    setEditing(true)
  }

  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const settings: Settings = {
      focus: clampNumber(Number(draft.focus) || 25, 1, 180),
      short: clampNumber(Number(draft.short) || 5, 1, 180),
      long: clampNumber(Number(draft.long) || 15, 1, 180),
    }

    setState((current) => ({
      ...current,
      settings,
      remaining: current.running
        ? current.remaining
        : settings[current.mode] * 60,
    }))
    setEditing(false)
  }

  return (
    <WidgetCard className="gap-3">
      <WidgetHeader
        icon={TimerReset}
        title="Pomodoro"
        action={
          editing ? null : (
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={startEditing}
              aria-label="Timer settings"
              className="text-muted-foreground"
            >
              <Settings2 />
            </Button>
          )
        }
      />

      <CardContent className="flex flex-1 flex-col gap-4">
        <WidgetTabs
          label="Timer mode"
          value={state.mode}
          items={modes}
          onChange={selectMode}
        />

        {editing ? (
          <form onSubmit={saveSettings} className="flex flex-1 flex-col gap-3">
            <div className="grid grid-cols-3 gap-2">
              {modes.map((mode) => (
                <label key={mode.value} className="flex flex-col gap-1.5">
                  <span className="text-[0.65rem] text-muted-foreground">
                    {mode.label}
                  </span>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={180}
                    value={draft[mode.value]}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [mode.value]: event.target.value,
                      }))
                    }
                    aria-label={`${mode.label} duration in minutes`}
                    className="h-8 [appearance:textfield] border-0 bg-muted/35 px-2 text-center text-sm tabular-nums shadow-none focus-visible:ring-2 focus-visible:ring-ring/25 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                </label>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2">
              <p className="text-[0.65rem] leading-relaxed text-muted-foreground">
                Durations are saved in minutes.
              </p>
              <div className="flex flex-none items-center gap-1">
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  onClick={() => setEditing(false)}
                  aria-label="Cancel timer settings"
                  className="text-muted-foreground"
                >
                  <X />
                </Button>
                <Button
                  type="submit"
                  size="icon-xs"
                  aria-label="Save timer settings"
                >
                  <Check />
                </Button>
              </div>
            </div>
          </form>
        ) : (
          <>
            <div className="flex flex-1 flex-col items-center justify-center gap-2">
              <span className="text-5xl leading-none font-light tracking-tighter tabular-nums sm:text-6xl">
                {formatDuration(remaining)}
              </span>

              <div
                role="progressbar"
                aria-label={`${modeLabels[state.mode]} progress`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress)}
                className="mt-1 h-1 w-full max-w-48 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-foreground/70 transition-[width] duration-500 ease-out motion-reduce:transition-none"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-center gap-2">
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                onClick={resetTimer}
                aria-label="Reset timer"
                className="text-muted-foreground"
              >
                <RotateCcw />
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={toggleTimer}
                className="min-w-24"
              >
                {state.running ? <Pause /> : <Play />}
                {state.running ? "Pause" : paused ? "Resume" : "Start"}
              </Button>

              <span
                className="flex w-16 justify-center text-[0.65rem] text-muted-foreground tabular-nums"
                title="Completed focus sessions"
              >
                {state.sessions} done
              </span>
            </div>
          </>
        )}
      </CardContent>
    </WidgetCard>
  )
}

export { PomodoroWidget }
