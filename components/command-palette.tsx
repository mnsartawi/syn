"use client"

import { Moon, Plus, Search, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"
import { widgetCatalog, type WidgetId } from "@/components/widgets/catalog"

function CommandPalette({
  activeWidgetIds,
  onAdd,
  onRemove,
  onOpenAddWidget,
}: {
  activeWidgetIds: WidgetId[]
  onAdd: (id: WidgetId) => void
  onRemove: (id: WidgetId) => void
  onOpenAddWidget: () => void
}) {
  const [open, setOpen] = useState(false)
  const [pendingAddWidget, setPendingAddWidget] = useState(false)
  const [modifier, setModifier] = useState("⌘")
  const { resolvedTheme, setTheme } = useTheme()

  const isDark = resolvedTheme === "dark"

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!/Mac|iPhone|iPad|iPod/.test(navigator.platform)) {
        setModifier("Ctrl")
      }
    }, 0)

    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.key.toLowerCase() !== "k" ||
        !(event.metaKey || event.ctrlKey)
      ) {
        return
      }

      event.preventDefault()
      setOpen((current) => !current)
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  function openWidgetPicker() {
    setPendingAddWidget(true)
    setOpen(false)
  }

  function toggleWidget(id: WidgetId, added: boolean) {
    if (added) onRemove(id)
    else onAdd(id)
    setOpen(false)
  }

  function toggleTheme() {
    setTheme(isDark ? "light" : "dark")
    setOpen(false)
  }

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        aria-label="Open command palette"
        className="gap-2 text-muted-foreground max-sm:size-8 max-sm:px-0"
      >
        <Search />
        <span className="hidden sm:inline">Search</span>
        <kbd className="ml-1 hidden h-5 items-center rounded-md border border-border/70 bg-muted/50 px-1.5 font-sans text-[0.65rem] font-medium sm:inline-flex">
          {modifier} K
        </kbd>
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        onOpenChangeComplete={(nextOpen) => {
          if (!nextOpen && pendingAddWidget) {
            setPendingAddWidget(false)
            onOpenAddWidget()
          }
        }}
        title="Command palette"
        description="Search for a command or widget."
        className="top-[15%] w-[min(40rem,calc(100vw-2rem))] rounded-2xl! duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-w-2xl data-open:slide-in-from-top-2 data-closed:duration-150 data-closed:slide-out-to-top-1"
      >
        <Command loop>
          <CommandInput placeholder="Type a command or search…" autoFocus />

          <CommandList className="max-h-80">
            <CommandEmpty>No results found.</CommandEmpty>

            <CommandGroup heading="Widgets">
              <CommandItem
                value="add widget browse picker"
                onSelect={openWidgetPicker}
              >
                <Plus />
                <span>Add widget…</span>
              </CommandItem>

              {widgetCatalog.map((widget) => {
                const added = activeWidgetIds.includes(widget.id)
                const Icon = widget.icon

                return (
                  <CommandItem
                    key={widget.id}
                    value={`${added ? "remove" : "add"} ${widget.name} ${widget.description}`}
                    data-checked={added}
                    onSelect={() => toggleWidget(widget.id, added)}
                  >
                    <Icon />
                    <span>
                      {added ? "Remove" : "Add"} {widget.name}
                    </span>
                  </CommandItem>
                )
              })}
            </CommandGroup>

            <CommandSeparator />

            <CommandGroup heading="Appearance">
              <CommandItem
                value="toggle theme dark light appearance"
                onSelect={toggleTheme}
              >
                {isDark ? <Sun /> : <Moon />}
                <span>Switch to {isDark ? "light" : "dark"} theme</span>
                <CommandShortcut>D</CommandShortcut>
              </CommandItem>
            </CommandGroup>
          </CommandList>

          <div className="flex items-center gap-3 border-t px-3 py-2 text-[0.7rem] text-muted-foreground">
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-border/70 bg-muted/50 px-1 font-sans">
                ↑
              </kbd>
              <kbd className="rounded border border-border/70 bg-muted/50 px-1 font-sans">
                ↓
              </kbd>
              navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-border/70 bg-muted/50 px-1 font-sans">
                ↵
              </kbd>
              select
            </span>
            <span className="ml-auto flex items-center gap-1">
              <kbd className="rounded border border-border/70 bg-muted/50 px-1 font-sans">
                esc
              </kbd>
              close
            </span>
          </div>
        </Command>
      </CommandDialog>
    </>
  )
}

export { CommandPalette }
