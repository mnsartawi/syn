"use client"

import { Flag, ListChecks, ListTodo, Plus, Trash2 } from "lucide-react"
import { useReducedMotion } from "framer-motion"
import { useCallback, useMemo, useState } from "react"
import type { FormEvent } from "react"
import { AnimateChildren } from "react-flip-children"

import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { usePersistentState } from "@/hooks/use-persistent-state"
import { createId, isRecord } from "@/lib/widget-helpers"
import { cn } from "@/lib/utils"

import { WidgetCard, WidgetHeader } from "./widget-card"
import { WidgetStatus } from "./widget-ui"

const STORAGE_KEY = "syn:todo-widget"

type Priority = "low" | "medium" | "high"

type Todo = {
  id: string
  text: string
  done: boolean
  priority: Priority
}

type TodoState = { items: Todo[] }

const priorities: Priority[] = ["low", "medium", "high"]

const priorityStyles: Record<Priority, string> = {
  low: "text-sky-600 dark:text-sky-400",
  medium: "text-amber-600 dark:text-amber-400",
  high: "text-rose-600 dark:text-rose-400",
}

const defaultState: TodoState = {
  items: [
    {
      id: "starter-plan",
      text: "Plan the day",
      done: true,
      priority: "medium",
    },
    {
      id: "starter-review",
      text: "Review pull requests",
      done: false,
      priority: "high",
    },
    {
      id: "starter-read",
      text: "Read for 20 minutes",
      done: false,
      priority: "low",
    },
  ],
}

function readTodoState(value: unknown): TodoState | null {
  if (!isRecord(value) || !Array.isArray(value.items)) return null

  const items: Todo[] = []

  for (const item of value.items) {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      typeof item.text !== "string" ||
      typeof item.done !== "boolean"
    ) {
      continue
    }

    const priority = priorities.includes(item.priority as Priority)
      ? (item.priority as Priority)
      : "medium"

    items.push({
      id: item.id,
      text: item.text.slice(0, 160),
      done: item.done,
      priority,
    })
  }

  return { items }
}

function ToDoWidget() {
  const reduceMotion = useReducedMotion()
  const [state, setState] = usePersistentState(
    STORAGE_KEY,
    defaultState,
    readTodoState
  )
  const [text, setText] = useState("")
  const [priority, setPriority] = useState<Priority>("medium")

  const completed = state.items.filter((item) => item.done).length
  const remaining = state.items.length - completed

  function addTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextText = text.trim()
    if (!nextText) return

    setState((current) => ({
      items: [
        ...current.items,
        { id: createId(), text: nextText, done: false, priority },
      ],
    }))
    setText("")
  }

  const toggleTodo = useCallback(
    (id: string) => {
      setState((current) => ({
        items: current.items.map((item) =>
          item.id === id ? { ...item, done: !item.done } : item
        ),
      }))
    },
    [setState]
  )

  const deleteTodo = useCallback(
    (id: string) => {
      setState((current) => ({
        items: current.items.filter((item) => item.id !== id),
      }))
    },
    [setState]
  )

  function cyclePriority() {
    const index = priorities.indexOf(priority)
    setPriority(priorities[(index + 1) % priorities.length])
  }

  function clearCompleted() {
    setState((current) => ({
      items: current.items.filter((item) => !item.done),
    }))
  }

  const todoRows = useMemo(
    () =>
      state.items.map((item) => (
        <li
          key={item.id}
          className="group/todo -mx-4 flex items-center gap-2 rounded-lg px-1.5 py-1.5 transition-[opacity,background-color] duration-200 hover:bg-muted/35 data-[adding]:opacity-0 data-[deleting]:opacity-0"
        >
          <Checkbox
            checked={item.done}
            onCheckedChange={() => toggleTodo(item.id)}
            aria-label={
              item.done
                ? `Mark "${item.text}" as not done`
                : `Complete "${item.text}"`
            }
          />

          <Flag
            className={cn(
              "size-3 flex-none opacity-70",
              priorityStyles[item.priority]
            )}
            strokeWidth={1.9}
            aria-label={`${item.priority} priority`}
          />

          <span
            className={cn(
              "min-w-0 flex-1 truncate text-sm transition-colors",
              item.done && "text-muted-foreground line-through"
            )}
          >
            {item.text}
          </span>

          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            onClick={() => deleteTodo(item.id)}
            aria-label={`Delete "${item.text}"`}
            className="mr-2 text-muted-foreground/65 opacity-50 transition-[opacity,color] duration-200 group-hover/todo:opacity-100 hover:text-destructive focus-visible:opacity-100 max-sm:opacity-100"
          >
            <Trash2 />
          </Button>
        </li>
      )),
    [state.items, toggleTodo, deleteTodo]
  )

  return (
    <WidgetCard className="gap-4">
      <WidgetHeader
        icon={ListTodo}
        title="To-do"
        action={
          <span className="text-xs text-muted-foreground tabular-nums">
            {remaining} left
          </span>
        }
      />

      <CardContent className="flex flex-1 flex-col gap-2.5">
        <form onSubmit={addTodo} className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={cyclePriority}
            aria-label={`Priority: ${priority}. Change priority`}
            title={`${priority} priority`}
            className={cn(
              "flex size-7 flex-none items-center justify-center rounded-lg transition-colors hover:bg-muted",
              priorityStyles[priority]
            )}
          >
            <Flag className="size-3.5" strokeWidth={1.9} />
          </button>

          <Input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Add a task…"
            aria-label="New task"
            maxLength={160}
            className="h-8 border-0 bg-muted/35 px-2.5 text-sm shadow-none focus-visible:ring-2 focus-visible:ring-ring/25"
          />

          <Button
            type="submit"
            size="icon-sm"
            variant="ghost"
            aria-label="Add task"
            disabled={!text.trim()}
            className="text-muted-foreground"
          >
            <Plus />
          </Button>
        </form>

        <div
          data-lenis-prevent=""
          className="max-h-52 overflow-y-auto overscroll-contain pr-1"
        >
          <ul className="-mx-1 space-y-0.5 pl-4">
            <AnimateChildren
              duration={reduceMotion ? 0 : 260}
              delayDeletion={reduceMotion ? 0 : 240}
              disableScaleAnimation
            >
              {todoRows}
            </AnimateChildren>
          </ul>
          {state.items.length === 0 ? (
            <WidgetStatus
              icon={ListChecks}
              title="Nothing on the list"
              description="Add a task above and make today a little lighter."
              className="py-5"
            />
          ) : null}
        </div>

        {completed > 0 ? (
          <div className="flex items-center justify-between gap-3 pt-0.5">
            <span className="text-[0.68rem] text-muted-foreground">
              {completed} completed
            </span>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={clearCompleted}
              className="text-muted-foreground"
            >
              Clear done
            </Button>
          </div>
        ) : null}
      </CardContent>
    </WidgetCard>
  )
}

export { ToDoWidget }
