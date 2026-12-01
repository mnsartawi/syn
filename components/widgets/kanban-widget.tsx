"use client"

import { ChevronLeft, ChevronRight, Columns3, Plus, X } from "lucide-react"
import { useState } from "react"
import type { DragEvent, FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { usePersistentState } from "@/hooks/use-persistent-state"
import { createId, isRecord } from "@/lib/widget-helpers"
import { cn } from "@/lib/utils"

import { WidgetCard, WidgetHeader } from "./widget-card"

const STORAGE_KEY = "syn:kanban-widget"

const columns = [
  {
    id: "todo",
    label: "To do",
    dot: "bg-muted-foreground/45",
  },
  {
    id: "progress",
    label: "In progress",
    dot: "bg-amber-500/80",
  },
  {
    id: "done",
    label: "Done",
    dot: "bg-emerald-500/80",
  },
] as const

type ColumnId = (typeof columns)[number]["id"]
type KanbanCard = { id: string; text: string }
type Board = Record<ColumnId, KanbanCard[]>
type KanbanState = { board: Board }

const defaultState: KanbanState = {
  board: {
    todo: [
      { id: "starter-notes", text: "Write release notes" },
      { id: "starter-copy", text: "Refresh the landing copy" },
    ],
    progress: [{ id: "starter-settings", text: "Finish the settings panel" }],
    done: [{ id: "starter-build", text: "Ship the weekly build" }],
  },
}

function readKanbanState(value: unknown): KanbanState | null {
  if (!isRecord(value) || !isRecord(value.board)) return null

  const board = {} as Board

  for (const column of columns) {
    const cards = value.board[column.id]
    if (!Array.isArray(cards)) {
      board[column.id] = []
      continue
    }

    board[column.id] = cards.flatMap((card) => {
      if (
        !isRecord(card) ||
        typeof card.id !== "string" ||
        typeof card.text !== "string"
      ) {
        return []
      }

      return [{ id: card.id, text: card.text.slice(0, 140) }]
    })
  }

  return { board }
}

function KanbanWidget() {
  const [state, setState] = usePersistentState(
    STORAGE_KEY,
    defaultState,
    readKanbanState
  )
  const [addingIn, setAddingIn] = useState<ColumnId | null>(null)
  const [draft, setDraft] = useState("")
  const [drag, setDrag] = useState<{
    cardId: string
    from: ColumnId
  } | null>(null)
  const [dragOver, setDragOver] = useState<ColumnId | null>(null)

  const totalCards = columns.reduce(
    (total, column) => total + state.board[column.id].length,
    0
  )

  function addCard(event: FormEvent<HTMLFormElement>, column: ColumnId) {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return

    setState((current) => ({
      board: {
        ...current.board,
        [column]: [...current.board[column], { id: createId(), text }],
      },
    }))
    setDraft("")
    setAddingIn(null)
  }

  function deleteCard(column: ColumnId, id: string) {
    setState((current) => ({
      board: {
        ...current.board,
        [column]: current.board[column].filter((card) => card.id !== id),
      },
    }))
  }

  function moveCard(from: ColumnId, to: ColumnId, id: string) {
    if (from === to) return

    setState((current) => {
      const card = current.board[from].find((item) => item.id === id)
      if (!card) return current

      return {
        board: {
          ...current.board,
          [from]: current.board[from].filter((item) => item.id !== id),
          [to]: [...current.board[to], card],
        },
      }
    })
  }

  function moveBy(column: ColumnId, id: string, direction: -1 | 1) {
    const index = columns.findIndex((item) => item.id === column)
    const target = columns[index + direction]
    if (!target) return

    moveCard(column, target.id, id)
  }

  function startDragging(
    event: DragEvent<HTMLDivElement>,
    column: ColumnId,
    id: string
  ) {
    event.dataTransfer.effectAllowed = "move"
    event.dataTransfer.setData("text/plain", id)
    setDrag({ cardId: id, from: column })
  }

  function dropOn(column: ColumnId) {
    if (!drag) return

    moveCard(drag.from, column, drag.cardId)
    setDrag(null)
    setDragOver(null)
  }

  function cancelAdding() {
    setAddingIn(null)
    setDraft("")
  }

  function openAdd(column: ColumnId) {
    setAddingIn(column)
    setDraft("")
  }

  return (
    <WidgetCard className="gap-3">
      <WidgetHeader
        icon={Columns3}
        title="Mini kanban"
        action={
          <span className="text-xs text-muted-foreground tabular-nums">
            {totalCards} cards
          </span>
        }
      />

      <CardContent className="flex flex-1 flex-col">
        <div className="grid grid-cols-3 gap-2.5">
          {columns.map((column) => {
            const index = columns.findIndex((item) => item.id === column.id)
            const cards = state.board[column.id]

            return (
              <section
                key={column.id}
                aria-label={column.label}
                onDragOver={(event) => {
                  event.preventDefault()
                  event.dataTransfer.dropEffect = "move"
                  setDragOver(column.id)
                }}
                onDragLeave={(event) => {
                  if (
                    !event.currentTarget.contains(
                      event.relatedTarget as Node | null
                    )
                  ) {
                    setDragOver(null)
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault()
                  dropOn(column.id)
                }}
                className={cn(
                  "flex min-h-44 flex-col gap-2 rounded-xl p-2 transition-colors duration-200",
                  dragOver === column.id && drag
                    ? "bg-muted/55 ring-1 ring-foreground/10"
                    : "bg-muted/30"
                )}
              >
                <div className="flex items-center justify-between gap-1 px-0.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 flex-none rounded-full",
                        column.dot
                      )}
                    />
                    <span className="truncate text-[0.68rem] font-medium">
                      {column.label}
                    </span>
                    <span className="text-[0.62rem] text-muted-foreground tabular-nums">
                      {cards.length}
                    </span>
                  </div>

                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    onClick={() => openAdd(column.id)}
                    aria-label={`Add card to ${column.label}`}
                    className="size-5 text-muted-foreground"
                  >
                    <Plus className="size-3" />
                  </Button>
                </div>

                <div className="flex flex-1 flex-col gap-1.5">
                  {cards.map((card) => (
                    <div
                      key={card.id}
                      draggable
                      onDragStart={(event) =>
                        startDragging(event, column.id, card.id)
                      }
                      onDragEnd={() => {
                        setDrag(null)
                        setDragOver(null)
                      }}
                      className={cn(
                        "group/card cursor-grab rounded-lg bg-background/80 p-2 ring-1 ring-border/40 transition-[opacity,box-shadow] active:cursor-grabbing",
                        drag?.cardId === card.id && "opacity-45"
                      )}
                    >
                      <p className="text-[0.7rem] leading-snug break-words">
                        {card.text}
                      </p>

                      <div className="mt-1 flex items-center justify-end gap-0.5 opacity-100 transition-opacity md:opacity-0 md:group-hover/card:opacity-100 md:focus-within:opacity-100">
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          onClick={() => moveBy(column.id, card.id, -1)}
                          disabled={index === 0}
                          aria-label={`Move "${card.text}" left`}
                          className="size-5 text-muted-foreground"
                        >
                          <ChevronLeft className="size-3" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          onClick={() => deleteCard(column.id, card.id)}
                          aria-label={`Delete "${card.text}"`}
                          className="size-5 text-muted-foreground hover:text-destructive"
                        >
                          <X className="size-3" />
                        </Button>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          onClick={() => moveBy(column.id, card.id, 1)}
                          disabled={index === columns.length - 1}
                          aria-label={`Move "${card.text}" right`}
                          className="size-5 text-muted-foreground"
                        >
                          <ChevronRight className="size-3" />
                        </Button>
                      </div>
                    </div>
                  ))}

                  {cards.length === 0 && addingIn !== column.id ? (
                    <p className="px-1 py-2 text-center text-[0.65rem] leading-relaxed text-muted-foreground/70">
                      {drag ? "Drop here" : "No cards yet"}
                    </p>
                  ) : null}
                </div>

                {addingIn === column.id ? (
                  <form
                    onSubmit={(event) => addCard(event, column.id)}
                    className="space-y-1.5"
                  >
                    <Input
                      autoFocus
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") cancelAdding()
                      }}
                      placeholder="Card title…"
                      aria-label={`New card in ${column.label}`}
                      maxLength={140}
                      className="h-7 border-0 bg-background/80 px-2 text-[0.7rem] shadow-none focus-visible:ring-2 focus-visible:ring-ring/25"
                    />
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        onClick={cancelAdding}
                        aria-label="Cancel adding card"
                        className="size-5 text-muted-foreground"
                      >
                        <X className="size-3" />
                      </Button>
                      <Button
                        type="submit"
                        size="icon-xs"
                        aria-label="Save card"
                        className="size-5"
                        disabled={!draft.trim()}
                      >
                        <Plus className="size-3" />
                      </Button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => openAdd(column.id)}
                    className="flex items-center justify-center gap-1 rounded-lg px-1.5 py-1 text-[0.65rem] text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground"
                  >
                    <Plus className="size-3" />
                    Add card
                  </button>
                )}
              </section>
            )
          })}
        </div>
      </CardContent>
    </WidgetCard>
  )
}

export { KanbanWidget }
