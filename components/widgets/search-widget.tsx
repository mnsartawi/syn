"use client"

import Image from "next/image"
import { ArrowRight, Check, ChevronDown, Search } from "lucide-react"
import { useState } from "react"
import type { FormEvent } from "react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { usePersistentState } from "@/hooks/use-persistent-state"

const engines = [
  {
    id: "duckduckgo",
    name: "DuckDuckGo",
    url: "https://duckduckgo.com/",
    icon: "/logos/duckduckgo.ico",
  },
  {
    id: "google",
    name: "Google",
    url: "https://www.google.com/search",
    icon: "/logos/google.ico",
  },
  {
    id: "bing",
    name: "Bing",
    url: "https://www.bing.com/search",
    icon: "/logos/bing.ico",
  },
  {
    id: "brave",
    name: "Brave",
    url: "https://search.brave.com/search",
    icon: "/logos/brave.ico",
  },
  {
    id: "ecosia",
    name: "Ecosia",
    url: "https://www.ecosia.org/search",
    icon: "/logos/ecosia.ico",
  },
] as const

type SearchEngine = (typeof engines)[number]["id"]

function normalizeSearchEngine(value: unknown): SearchEngine | null {
  return engines.some((engine) => engine.id === value)
    ? (value as SearchEngine)
    : null
}

function SearchWidget() {
  const [engineId, setEngineId] = usePersistentState<SearchEngine>(
    "syn:search-widget:engine",
    "duckduckgo",
    normalizeSearchEngine
  )
  const [query, setQuery] = useState("")
  const engine = engines.find((item) => item.id === engineId) ?? engines[0]

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const searchTerm = query.trim()
    if (!searchTerm) return

    const url = new URL(engine.url)
    url.searchParams.set("q", searchTerm)
    window.open(url.toString(), "_blank", "noopener,noreferrer")
  }

  return (
    <div className="pointer-events-none flex w-full flex-col items-center gap-4 px-4 py-3">
      <Image
        src="/syn-dark.png"
        alt="Syn"
        width={80}
        height={80}
        draggable={false}
        className="size-20 scale-x-[0.7] scale-y-[0.58] object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.28)] dark:hidden"
      />
      <Image
        src="/syn.png"
        alt=""
        width={80}
        height={80}
        draggable={false}
        aria-hidden="true"
        className="hidden size-20 object-contain drop-shadow-[0_3px_10px_rgba(255,255,255,0.25)] dark:block"
      />

      <form
        onSubmit={submitSearch}
        className="pointer-events-auto w-full max-w-2xl"
      >
        <InputGroup className="h-11 rounded-full border-0 bg-muted/70 shadow-none focus-within:ring-2 focus-within:ring-ring/40">
          <InputGroupAddon className="pl-3 text-foreground/70">
            <Search className="size-4" aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="What would you like to find?"
            aria-label="Search the web"
            autoComplete="off"
          />
          <InputGroupAddon align="inline-end" className="gap-1 pr-1">
            <DropdownMenu>
              <DropdownMenuTrigger
                type="button"
                aria-label={`Search engine: ${engine.name}`}
                className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <Image
                  src={engine.icon}
                  alt=""
                  width={16}
                  height={16}
                  unoptimized
                  className="size-4 object-contain"
                />
                {engine.name}
                <ChevronDown className="size-3" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {engines.map((item) => (
                  <DropdownMenuItem
                    key={item.id}
                    onClick={() => setEngineId(item.id)}
                  >
                    <Image
                      src={item.icon}
                      alt=""
                      width={16}
                      height={16}
                      unoptimized
                      className="size-4 object-contain"
                    />
                    {item.name}
                    {item.id === engineId ? (
                      <Check className="ml-auto size-4" aria-hidden="true" />
                    ) : null}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <InputGroupButton
              type="submit"
              size="icon-sm"
              aria-label="Search"
              className="rounded-lg text-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <ArrowRight className="-translate-x-2" />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>
    </div>
  )
}

export { SearchWidget }
