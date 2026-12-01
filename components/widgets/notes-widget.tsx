"use client"

import { Check, Plus, StickyNote, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { usePersistentState } from "@/hooks/use-persistent-state"
import { createId, isRecord } from "@/lib/widget-helpers"
import { cn } from "@/lib/utils"

import { WidgetCard, WidgetHeader } from "./widget-card"

const STORAGE_KEY = "syn:notes-widget"

type Note = { id: string; body: string }
type NotesState = { notes: Note[]; activeId: string }

const defaultState: NotesState = {
  notes: [
    {
      id: "starter-note",
      body: "A quiet place for thoughts, links, and things to remember. Everything saves as you type.",
    },
  ],
  activeId: "starter-note",
}

function readNotesState(value: unknown): NotesState | null {
  if (!isRecord(value) || !Array.isArray(value.notes)) return null

  const notes: Note[] = []

  for (const note of value.notes) {
    if (
      !isRecord(note) ||
      typeof note.id !== "string" ||
      typeof note.body !== "string"
    ) {
      continue
    }

    notes.push({ id: note.id, body: note.body.slice(0, 8000) })
  }

  if (notes.length === 0) return null

  const activeId =
    typeof value.activeId === "string" &&
    notes.some((note) => note.id === value.activeId)
      ? value.activeId
      : notes[0].id

  return { notes, activeId }
}

function noteLabel(note: Note, index: number) {
  const firstLine = note.body.trim().split("\n")[0]?.trim()
  return firstLine ? firstLine.slice(0, 22) : `Note ${index + 1}`
}

function NotesWidget() {
  const [state, setState, hydrated] = usePersistentState(
    STORAGE_KEY,
    defaultState,
    readNotesState
  )

  const activeNote =
    state.notes.find((note) => note.id === state.activeId) ?? state.notes[0]

  function addNote() {
    const note = { id: createId(), body: "" }
    setState((current) => ({
      notes: [...current.notes, note],
      activeId: note.id,
    }))
  }

  function deleteNote() {
    if (state.notes.length <= 1) return

    setState((current) => {
      const index = current.notes.findIndex(
        (note) => note.id === current.activeId
      )
      const remaining = current.notes.filter(
        (note) => note.id !== current.activeId
      )
      const nextActive =
        remaining[Math.min(Math.max(index, 0), remaining.length - 1)]

      return { notes: remaining, activeId: nextActive.id }
    })
  }

  function updateActiveNote(body: string) {
    setState((current) => ({
      ...current,
      notes: current.notes.map((note) =>
        note.id === current.activeId ? { ...note, body } : note
      ),
    }))
  }

  return (
    <WidgetCard className="gap-3">
      <WidgetHeader
        icon={StickyNote}
        title="Quick notes"
        action={
          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={deleteNote}
              disabled={state.notes.length <= 1}
              aria-label="Delete note"
              className="text-muted-foreground"
            >
              <Trash2 />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={addNote}
              aria-label="Add note"
              className="text-muted-foreground"
            >
              <Plus />
            </Button>
          </div>
        }
      />

      <div className="no-scrollbar flex gap-1 overflow-x-auto px-(--card-spacing)">
        {state.notes.map((note, index) => {
          const active = note.id === state.activeId

          return (
            <button
              key={note.id}
              type="button"
              onClick={() =>
                setState((current) => ({
                  ...current,
                  activeId: note.id,
                }))
              }
              aria-pressed={active}
              title={noteLabel(note, index)}
              className={cn(
                "max-w-36 flex-none truncate rounded-md px-2 py-1 text-xs font-medium transition-colors duration-200",
                active
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:bg-muted/40 hover:text-foreground"
              )}
            >
              {noteLabel(note, index)}
            </button>
          )
        })}
      </div>

      <CardContent className="flex flex-1 flex-col gap-2">
        <Textarea
          value={activeNote?.body ?? ""}
          onChange={(event) => updateActiveNote(event.target.value)}
          placeholder="Start typing…"
          aria-label="Note content"
          maxLength={8000}
          className="min-h-36 flex-1 resize-none rounded-xl border-0 bg-muted/30 px-3 py-2.5 text-sm leading-relaxed shadow-none focus-visible:ring-2 focus-visible:ring-ring/25"
        />

        <div className="flex items-center gap-1.5 text-[0.65rem] text-muted-foreground">
          <Check className="size-3" strokeWidth={2} aria-hidden="true" />
          {hydrated ? "Saved automatically" : "Loading your notes…"}
        </div>
      </CardContent>
    </WidgetCard>
  )
}

export { NotesWidget }
