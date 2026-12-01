"use client"

import { Globe, MapPin, Plus, X } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { usePersistentState } from "@/hooks/use-persistent-state"
import { useNow } from "@/hooks/use-now"
import { createId, isRecord } from "@/lib/widget-helpers"

import { WidgetCard, WidgetHeader } from "./widget-card"
import { WidgetStatus } from "./widget-ui"

const STORAGE_KEY = "syn:world-clock-widget"

type City = {
  id: string
  label: string
  country: string
  timeZone: string
}

type WorldClockState = { cities: City[] }

const cityOptions = [
  { label: "New York", country: "United States", timeZone: "America/New_York" },
  {
    label: "Los Angeles",
    country: "United States",
    timeZone: "America/Los_Angeles",
  },
  { label: "Chicago", country: "United States", timeZone: "America/Chicago" },
  { label: "Denver", country: "United States", timeZone: "America/Denver" },
  { label: "Toronto", country: "Canada", timeZone: "America/Toronto" },
  { label: "Vancouver", country: "Canada", timeZone: "America/Vancouver" },
  { label: "Mexico City", country: "Mexico", timeZone: "America/Mexico_City" },
  { label: "São Paulo", country: "Brazil", timeZone: "America/Sao_Paulo" },
  {
    label: "Buenos Aires",
    country: "Argentina",
    timeZone: "America/Argentina/Buenos_Aires",
  },
  { label: "London", country: "United Kingdom", timeZone: "Europe/London" },
  { label: "Dublin", country: "Ireland", timeZone: "Europe/Dublin" },
  { label: "Lisbon", country: "Portugal", timeZone: "Europe/Lisbon" },
  { label: "Paris", country: "France", timeZone: "Europe/Paris" },
  { label: "Berlin", country: "Germany", timeZone: "Europe/Berlin" },
  { label: "Madrid", country: "Spain", timeZone: "Europe/Madrid" },
  { label: "Rome", country: "Italy", timeZone: "Europe/Rome" },
  { label: "Amsterdam", country: "Netherlands", timeZone: "Europe/Amsterdam" },
  { label: "Stockholm", country: "Sweden", timeZone: "Europe/Stockholm" },
  { label: "Oslo", country: "Norway", timeZone: "Europe/Oslo" },
  { label: "Helsinki", country: "Finland", timeZone: "Europe/Helsinki" },
  { label: "Reykjavík", country: "Iceland", timeZone: "Atlantic/Reykjavik" },
  { label: "Athens", country: "Greece", timeZone: "Europe/Athens" },
  { label: "Istanbul", country: "Türkiye", timeZone: "Europe/Istanbul" },
  { label: "Moscow", country: "Russia", timeZone: "Europe/Moscow" },
  { label: "Dubai", country: "United Arab Emirates", timeZone: "Asia/Dubai" },
  { label: "Mumbai", country: "India", timeZone: "Asia/Kolkata" },
  { label: "Kathmandu", country: "Nepal", timeZone: "Asia/Kathmandu" },
  { label: "Bangkok", country: "Thailand", timeZone: "Asia/Bangkok" },
  { label: "Singapore", country: "Singapore", timeZone: "Asia/Singapore" },
  { label: "Hong Kong", country: "Hong Kong", timeZone: "Asia/Hong_Kong" },
  { label: "Shanghai", country: "China", timeZone: "Asia/Shanghai" },
  { label: "Seoul", country: "South Korea", timeZone: "Asia/Seoul" },
  { label: "Tokyo", country: "Japan", timeZone: "Asia/Tokyo" },
  { label: "Sydney", country: "Australia", timeZone: "Australia/Sydney" },
  { label: "Melbourne", country: "Australia", timeZone: "Australia/Melbourne" },
  { label: "Auckland", country: "New Zealand", timeZone: "Pacific/Auckland" },
  { label: "Honolulu", country: "United States", timeZone: "Pacific/Honolulu" },
  {
    label: "Anchorage",
    country: "United States",
    timeZone: "America/Anchorage",
  },
  {
    label: "Cape Town",
    country: "South Africa",
    timeZone: "Africa/Johannesburg",
  },
  { label: "Lagos", country: "Nigeria", timeZone: "Africa/Lagos" },
  { label: "Nairobi", country: "Kenya", timeZone: "Africa/Nairobi" },
  { label: "Cairo", country: "Egypt", timeZone: "Africa/Cairo" },
  { label: "Jerusalem", country: "Israel", timeZone: "Asia/Jerusalem" },
  { label: "UTC", country: "Coordinated Universal Time", timeZone: "Etc/UTC" },
] as const

const defaultState: WorldClockState = {
  cities: [
    {
      id: "local",
      label: "Local",
      country: "Your time zone",
      timeZone: "local",
    },
    {
      id: "london",
      label: "London",
      country: "United Kingdom",
      timeZone: "Europe/London",
    },
    {
      id: "tokyo",
      label: "Tokyo",
      country: "Japan",
      timeZone: "Asia/Tokyo",
    },
  ],
}

function isValidTimeZone(timeZone: string) {
  if (timeZone === "local") return true

  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format()
    return true
  } catch {
    return false
  }
}

function readWorldClockState(value: unknown): WorldClockState | null {
  if (!isRecord(value) || !Array.isArray(value.cities)) return null

  const cities: City[] = []
  const seen = new Set<string>()

  for (const city of value.cities) {
    if (
      !isRecord(city) ||
      typeof city.id !== "string" ||
      typeof city.label !== "string" ||
      typeof city.timeZone !== "string" ||
      !isValidTimeZone(city.timeZone) ||
      seen.has(city.id)
    ) {
      continue
    }

    seen.add(city.id)
    cities.push({
      id: city.id,
      label: city.label.slice(0, 40),
      country:
        typeof city.country === "string" ? city.country.slice(0, 60) : "",
      timeZone: city.timeZone,
    })
  }

  return { cities }
}

function formatTime(now: Date | null, timeZone: string) {
  if (!now) return "--:--"

  try {
    return new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: timeZone === "local" ? undefined : timeZone,
    }).format(now)
  } catch {
    return "--:--"
  }
}

function formatDay(now: Date | null, timeZone: string) {
  if (!now) return ""

  try {
    const weekday = new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      timeZone: timeZone === "local" ? undefined : timeZone,
    }).format(now)

    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timeZone === "local" ? undefined : timeZone,
      timeZoneName: "shortOffset",
    }).formatToParts(now)
    const offset = parts.find((part) => part.type === "timeZoneName")?.value

    return offset ? `${weekday} · ${offset}` : weekday
  } catch {
    return ""
  }
}

function WorldClockWidget() {
  const now = useNow()
  const [state, setState] = usePersistentState(
    STORAGE_KEY,
    defaultState,
    readWorldClockState
  )
  const [dialogOpen, setDialogOpen] = useState(false)

  function addCity(option: (typeof cityOptions)[number]) {
    setState((current) => {
      if (current.cities.some((city) => city.timeZone === option.timeZone)) {
        return current
      }

      return {
        cities: [
          ...current.cities,
          {
            id: createId(),
            label: option.label,
            country: option.country,
            timeZone: option.timeZone,
          },
        ],
      }
    })
    setDialogOpen(false)
  }

  function removeCity(id: string) {
    setState((current) => ({
      cities: current.cities.filter((city) => city.id !== id),
    }))
  }

  const selectedTimeZones = new Set(state.cities.map((city) => city.timeZone))

  return (
    <>
      <WidgetCard className="gap-3">
        <WidgetHeader
          icon={Globe}
          title="World clock"
          action={
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              onClick={() => setDialogOpen(true)}
              aria-label="Add city"
              className="text-muted-foreground"
            >
              <Plus />
            </Button>
          }
        />

        <CardContent className="flex flex-1 flex-col">
          {state.cities.length === 0 ? (
            <WidgetStatus
              icon={Globe}
              title="No cities yet"
              description="Add a city to keep an eye on another time zone."
              action={
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => setDialogOpen(true)}
                >
                  Add city
                </Button>
              }
              className="py-5"
            />
          ) : (
            <ul className="-mx-2 space-y-0.5">
              {state.cities.map((city) => (
                <li
                  key={city.id}
                  className="group/city -mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/30"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium tracking-tight">
                      {city.label}
                    </p>
                    <p className="truncate text-[0.65rem] text-muted-foreground">
                      {city.country || city.timeZone}
                    </p>
                  </div>

                  <div className="flex flex-none items-center gap-2">
                    <div className="text-right">
                      <p className="text-base leading-tight font-medium tabular-nums">
                        {formatTime(now, city.timeZone)}
                      </p>
                      <p className="text-[0.62rem] text-muted-foreground">
                        {formatDay(now, city.timeZone)}
                      </p>
                    </div>

                    <Button
                      type="button"
                      size="icon-xs"
                      variant="ghost"
                      onClick={() => removeCity(city.id)}
                      aria-label={`Remove ${city.label}`}
                      className="text-muted-foreground opacity-0 transition-opacity group-hover/city:opacity-100 focus-visible:opacity-100 max-sm:opacity-60"
                    >
                      <X />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </WidgetCard>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="gap-0 overflow-hidden rounded-2xl p-0 duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-w-[23rem] data-open:zoom-in-[0.98] data-closed:zoom-out-[0.98]">
          <DialogHeader className="gap-1 px-4 pt-4 pr-10 pb-3">
            <DialogTitle className="text-sm">Add a city</DialogTitle>
            <DialogDescription className="text-xs">
              Choose a city to show its local time.
            </DialogDescription>
          </DialogHeader>

          <Command className="rounded-none bg-transparent p-0">
            <CommandInput placeholder="Search cities…" autoFocus />

            <CommandList className="max-h-64 px-2 pt-1 pb-2">
              <CommandEmpty className="py-6 text-xs">
                No cities found.
              </CommandEmpty>

              <CommandGroup className="p-0">
                {cityOptions
                  .filter((city) => !selectedTimeZones.has(city.timeZone))
                  .map((city) => (
                    <CommandItem
                      key={city.timeZone}
                      value={`${city.label} ${city.country} ${city.timeZone}`}
                      onSelect={() => addCity(city)}
                      className="gap-2.5 rounded-lg px-2 py-2"
                    >
                      <span className="flex size-8 flex-none items-center justify-center rounded-lg border border-border/50 bg-muted/40">
                        <MapPin className="size-4" strokeWidth={1.8} />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {city.label}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                          {city.country}
                        </span>
                      </span>
                    </CommandItem>
                  ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  )
}

export { WorldClockWidget }
