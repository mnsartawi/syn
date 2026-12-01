"use client"

import { CalendarCheck2, Check, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import type { FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useNow } from "@/hooks/use-now"
import { usePersistentState } from "@/hooks/use-persistent-state"
import { createId, dateKey, isRecord, lastNDays } from "@/lib/widget-helpers"
import { cn } from "@/lib/utils"

import { WidgetCard, WidgetHeader } from "./widget-card"
import { WidgetStatus } from "./widget-ui"

const STORAGE_KEY = "syn:habits-widget"

type Habit = {
  id: string
  name: string
  checks: string[]
}

type HabitState = { habits: Habit[] }

const defaultState: HabitState = {
  habits: [
    { id: "starter-move", name: "Move", checks: [] },
    { id: "starter-read", name: "Read", checks: [] },
    { id: "starter-focus", name: "Deep work", checks: [] },
  ],
}

function readHabitState(value: unknown): HabitState | null {
  if (!isRecord(value) || !Array.isArray(value.habits)) return null

  const habits: Habit[] = []

  for (const habit of value.habits) {
    if (
      !isRecord(habit) ||
      typeof habit.id !== "string" ||
      typeof habit.name !== "string"
    ) {
      continue
    }

    const checks = Array.isArray(habit.checks)
      ? habit.checks.filter(
          (check): check is string =>
            typeof check === "string" && /^\d{4}-\d{2}-\d{2}$/.test(check)
        )
      : []

    habits.push({
      id: habit.id,
      name: habit.name.slice(0, 28),
      checks: [...new Set(checks)],
    })
  }

  return { habits }
}

function HabitWidget() {
  const [state, setState] = usePersistentState(
    STORAGE_KEY,
    defaultState,
    readHabitState
  )
  const now = useNow(60_000)
  const [name, setName] = useState("")

  const days = now ? lastNDays(7, now) : []
  const today = now ? dateKey(now) : null
  const weekChecks = days.reduce(
    (total, day) =>
      total +
      state.habits.filter((habit) => habit.checks.includes(day.key)).length,
    0
  )

  function addHabit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextName = name.trim()
    if (!nextName) return

    setState((current) => ({
      habits: [
        ...current.habits,
        { id: createId(), name: nextName, checks: [] },
      ],
    }))
    setName("")
  }

  function removeHabit(id: string) {
    setState((current) => ({
      habits: current.habits.filter((habit) => habit.id !== id),
    }))
  }

  function toggleDay(id: string, day: string) {
    setState((current) => ({
      habits: current.habits.map((habit) => {
        if (habit.id !== id) return habit

        const checked = habit.checks.includes(day)
        return {
          ...habit,
          checks: checked
            ? habit.checks.filter((check) => check !== day)
            : [...habit.checks, day],
        }
      }),
    }))
  }

  return (
    <WidgetCard className="gap-3">
      <WidgetHeader
        icon={CalendarCheck2}
        title="Habits"
        action={
          <span className="text-[0.68rem] text-muted-foreground tabular-nums">
            {days.length > 0
              ? `${weekChecks}/${state.habits.length * 7} this week`
              : "Loading week…"}
          </span>
        }
      />

      <CardContent className="flex flex-1 flex-col gap-3">
        {state.habits.length === 0 ? (
          <WidgetStatus
            icon={CalendarCheck2}
            title="No habits yet"
            description="Add a habit below and start building a rhythm."
            className="py-5"
          />
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)_repeat(7,1.15rem)_1rem] items-center gap-x-1 gap-y-2">
            <span aria-hidden="true" />

            {days.length > 0
              ? days.map((day) => (
                  <span
                    key={day.key}
                    title={day.date.toLocaleDateString("en-US", {
                      weekday: "long",
                      month: "short",
                      day: "numeric",
                    })}
                    className={cn(
                      "text-center text-[0.6rem] font-medium uppercase",
                      day.key === today
                        ? "text-foreground"
                        : "text-muted-foreground/70"
                    )}
                  >
                    {day.weekday}
                  </span>
                ))
              : Array.from({ length: 7 }, (_, index) => (
                  <span
                    key={index}
                    aria-hidden="true"
                    className="text-center text-[0.6rem] text-muted-foreground/40"
                  >
                    ·
                  </span>
                ))}

            <span aria-hidden="true" />

            {state.habits.map((habit) => (
              <div key={habit.id} className="group/habit contents">
                <div className="flex min-w-0 items-center gap-1">
                  <span className="truncate text-xs font-medium">
                    {habit.name}
                  </span>
                </div>

                {days.length > 0
                  ? days.map((day) => {
                      const checked = habit.checks.includes(day.key)

                      return (
                        <button
                          key={`${habit.id}-${day.key}`}
                          type="button"
                          onClick={() => toggleDay(habit.id, day.key)}
                          aria-pressed={checked}
                          aria-label={`${habit.name} on ${day.date.toLocaleDateString(
                            "en-US",
                            { weekday: "long", month: "short", day: "numeric" }
                          )}`}
                          className={cn(
                            "relative flex size-[1.15rem] items-center justify-center justify-self-center rounded-full transition-colors duration-200",
                            checked
                              ? "bg-foreground text-background"
                              : "bg-muted/60 text-transparent hover:bg-muted",
                            day.key === today &&
                              "ring-1 ring-foreground/35 ring-offset-2 ring-offset-card"
                          )}
                        >
                          <Check className="size-2.5" strokeWidth={2.6} />
                        </button>
                      )
                    })
                  : Array.from({ length: 7 }, (_, index) => (
                      <span
                        key={`${habit.id}-placeholder-${index}`}
                        aria-hidden="true"
                        className="size-[1.15rem] justify-self-center rounded-full bg-muted/40"
                      />
                    ))}

                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  onClick={() => removeHabit(habit.id)}
                  aria-label={`Delete ${habit.name}`}
                  className="justify-self-end text-muted-foreground opacity-0 transition-opacity group-focus-within/habit:opacity-100 group-hover/habit:opacity-100 focus-visible:opacity-100 max-sm:opacity-60"
                >
                  <Trash2 className="size-3" />
                </Button>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={addHabit} className="flex items-center gap-1.5">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Add a habit…"
            aria-label="New habit"
            maxLength={28}
            className="h-7 border-0 bg-muted/35 px-2.5 text-xs shadow-none focus-visible:ring-2 focus-visible:ring-ring/25"
          />
          <Button
            type="submit"
            size="icon-xs"
            variant="ghost"
            aria-label="Add habit"
            disabled={!name.trim()}
            className="text-muted-foreground"
          >
            <Plus />
          </Button>
        </form>
      </CardContent>
    </WidgetCard>
  )
}

export { HabitWidget }
