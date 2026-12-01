import {
  CalendarCheck2,
  Camera,
  ChartCandlestick,
  Clock,
  Clock3,
  Columns3,
  Compass,
  Gauge,
  Globe,
  Lightbulb,
  ListTodo,
  Newspaper,
  Quote,
  Search,
  Sparkles,
  StickyNote,
  TimerReset,
} from "lucide-react"
import type { AriaAttributes, ComponentType } from "react"
import { SiGithub } from "react-icons/si"

type WidgetIcon = ComponentType<{
  className?: string
  strokeWidth?: number
  "aria-hidden"?: AriaAttributes["aria-hidden"]
}>

export type WidgetId =
  | "clock"
  | "custom"
  | "countdown"
  | "todo"
  | "notes"
  | "pomodoro"
  | "habits"
  | "kanban"
  | "worldClock"
  | "news"
  | "market"
  | "github"
  | "speed"
  | "photo"
  | "quote"
  | "inspiration"
  | "discover"
  | "search"

export type WidgetDefinition = {
  id: WidgetId
  name: string
  description: string
  icon: WidgetIcon
}

export const widgetCatalog: WidgetDefinition[] = [
  {
    id: "clock",
    name: "Clock",
    description: "Time, date, and how much of the day is left.",
    icon: Clock3,
  },
  {
    id: "custom",
    name: "Custom",
    description: "A card you can edit and make your own.",
    icon: Sparkles,
  },
  {
    id: "countdown",
    name: "Countdown",
    description: "Countdown till something important happens.",
    icon: Clock,
  },
  {
    id: "todo",
    name: "To-do",
    description: "A simple checklist for the day, with priorities.",
    icon: ListTodo,
  },
  {
    id: "notes",
    name: "Quick notes",
    description: "A scratchpad that saves everything as you type.",
    icon: StickyNote,
  },
  {
    id: "pomodoro",
    name: "Pomodoro",
    description: "Focus sessions with short and long breaks.",
    icon: TimerReset,
  },
  {
    id: "habits",
    name: "Habits",
    description: "Check off daily habits and see your week.",
    icon: CalendarCheck2,
  },
  {
    id: "kanban",
    name: "Mini kanban",
    description: "A small board to move work from idea to done.",
    icon: Columns3,
  },
  {
    id: "worldClock",
    name: "World clock",
    description: "Local times for the places that matter.",
    icon: Globe,
  },
  {
    id: "news",
    name: "News feed",
    description: "Headlines from Hacker News and Dev.to.",
    icon: Newspaper,
  },
  {
    id: "market",
    name: "Markets",
    description: "Prices for stocks, indexes, and crypto at a glance.",
    icon: ChartCandlestick,
  },
  {
    id: "github",
    name: "GitHub activity",
    description: "Public profile stats and recent activity.",
    icon: SiGithub,
  },
  {
    id: "speed",
    name: "Internet speed",
    description: "Measure ping, download, and upload speed.",
    icon: Gauge,
  },
  {
    id: "photo",
    name: "Photo of the day",
    description: "A featured image from Wikimedia Commons, daily.",
    icon: Camera,
  },
  {
    id: "quote",
    name: "Quote of the day",
    description: "A handpicked quote for the day.",
    icon: Quote,
  },
  {
    id: "inspiration",
    name: "Daily inspiration",
    description: "A daily thought, fact, or small challenge.",
    icon: Lightbulb,
  },
  {
    id: "discover",
    name: "Discover",
    description: "Handpicked corners of the web to explore.",
    icon: Compass,
  },
  {
    id: "search",
    name: "Web search",
    description: "Search the web with the engine you prefer.",
    icon: Search,
  },
]

export const defaultWidgetIds: WidgetId[] = ["clock", "custom", "countdown"]

export const widgetSpans: Record<WidgetId, string> = {
  clock: "xl:col-span-6",
  custom: "xl:col-span-6",
  countdown: "xl:col-span-6",
  todo: "xl:col-span-6",
  notes: "xl:col-span-6",
  pomodoro: "xl:col-span-6",
  habits: "xl:col-span-6",
  kanban: "xl:col-span-12",
  worldClock: "xl:col-span-6",
  news: "xl:col-span-6",
  market: "xl:col-span-6",
  github: "xl:col-span-6",
  speed: "xl:col-span-6",
  photo: "xl:col-span-6",
  quote: "xl:col-span-6",
  inspiration: "xl:col-span-6",
  discover: "xl:col-span-6",
  search: "md:col-span-2 xl:col-span-12",
}
