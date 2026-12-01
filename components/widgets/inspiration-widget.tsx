"use client"

import { Lightbulb, RefreshCw } from "lucide-react"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import { usePersistentState } from "@/hooks/use-persistent-state"
import { dayIndex, isRecord } from "@/lib/widget-helpers"

import { WidgetCard, WidgetHeader } from "./widget-card"
import { WidgetTabs } from "./widget-ui"

const STORAGE_KEY = "syn:inspiration-widget"

const categories = [
  { value: "thought", label: "Thought" },
  { value: "fact", label: "Fact" },
  { value: "challenge", label: "Challenge" },
] as const

type Category = (typeof categories)[number]["value"]

type Inspiration = {
  text: string
  note: string
}

const inspirations: Record<Category, readonly Inspiration[]> = {
  thought: [
    {
      text: "You do not rise to the level of your goals. You fall to the level of your systems.",
      note: "James Clear",
    },
    {
      text: "How we spend our days is, of course, how we spend our lives.",
      note: "Annie Dillard",
    },
    {
      text: "Attention is the rarest and purest form of generosity.",
      note: "Simone Weil",
    },
    {
      text: "The world is full of magical things patiently waiting for our wits to grow sharper.",
      note: "Eden Phillpotts",
    },
    {
      text: "Nothing in life is to be feared, it is only to be understood.",
      note: "Marie Curie",
    },
    {
      text: "The best way out is always through.",
      note: "Robert Frost",
    },
    {
      text: "A ship in harbor is safe, but that is not what ships are built for.",
      note: "John A. Shedd",
    },
    {
      text: "What we fear doing most is usually what we most need to do.",
      note: "Tim Ferriss",
    },
    {
      text: "Tell me, what is it you plan to do with your one wild and precious life?",
      note: "Mary Oliver",
    },
    {
      text: "The mind is everything. What you think you become.",
      note: "Attributed to Buddha",
    },
  ],
  fact: [
    {
      text: "A day on Venus is longer than its year. It takes 243 Earth days to rotate once and 225 to orbit the Sun.",
      note: "NASA",
    },
    {
      text: "Octopuses have three hearts and blue blood, thanks to copper-based hemocyanin.",
      note: "Natural history",
    },
    {
      text: "Light from the Sun takes about 8 minutes and 20 seconds to reach Earth.",
      note: "Astronomy",
    },
    {
      text: "Bananas are botanically berries, while strawberries are not.",
      note: "Botany",
    },
    {
      text: "Wombats produce cube-shaped droppings. The shape keeps them from rolling away.",
      note: "Biology",
    },
    {
      text: "There are more possible chess games than there are atoms in the observable universe.",
      note: "Mathematics",
    },
    {
      text: "Honey can stay edible for thousands of years when it is sealed and stored well.",
      note: "Food science",
    },
    {
      text: "The Eiffel Tower can grow about 15 centimeters taller in summer as its iron expands.",
      note: "Physics",
    },
    {
      text: "Your nose can tell apart more than a trillion different scents.",
      note: "Science, 2014",
    },
    {
      text: "The Moon drifts about 3.8 centimeters away from Earth every year, slowly lengthening our days.",
      note: "Astronomy",
    },
  ],
  challenge: [
    {
      text: "Write down the three things you want to finish today. Start with the smallest.",
      note: "A gentle nudge",
    },
    {
      text: "Take a ten-minute walk without your phone. Notice what you notice.",
      note: "A small reset",
    },
    {
      text: "Send a message to someone you have been meaning to thank.",
      note: "Connection",
    },
    {
      text: "Clear one surface in your workspace. Let the calm spread.",
      note: "One small thing",
    },
    {
      text: "Spend five minutes on the thing you keep postponing. Just five.",
      note: "Start small",
    },
    {
      text: "Drink a glass of water before your next coffee.",
      note: "A tiny kindness",
    },
    {
      text: "Close three browser tabs you no longer need.",
      note: "Less noise",
    },
    {
      text: "Read one page of a book that has been waiting for you.",
      note: "A quiet minute",
    },
    {
      text: "Step outside and look at the sky for a full minute.",
      note: "Look up",
    },
    {
      text: "Write one sentence about what went well yesterday.",
      note: "Reflect",
    },
  ],
}

type InspirationState = {
  category: Category
  offset: number
}

const defaultState: InspirationState = { category: "thought", offset: 0 }

function isCategory(value: unknown): value is Category {
  return categories.some((category) => category.value === value)
}

function readInspirationState(value: unknown): InspirationState | null {
  if (!isRecord(value)) return null

  return {
    category: isCategory(value.category)
      ? value.category
      : defaultState.category,
    offset:
      typeof value.offset === "number" && Number.isFinite(value.offset)
        ? Math.max(0, Math.trunc(value.offset))
        : 0,
  }
}

function InspirationWidget() {
  const [state, setState] = usePersistentState(
    STORAGE_KEY,
    defaultState,
    readInspirationState
  )
  const [today, setToday] = useState<number | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setToday(dayIndex()), 0)
    return () => window.clearTimeout(timer)
  }, [])

  const items = inspirations[state.category]
  const index =
    ((((today ?? 0) + state.offset) % items.length) + items.length) %
    items.length
  const item = items[index]

  function showAnother() {
    setState((current) => ({ ...current, offset: current.offset + 1 }))
  }

  return (
    <WidgetCard className="gap-4">
      <WidgetHeader
        icon={Lightbulb}
        title="Daily inspiration"
        action={
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            onClick={showAnother}
            aria-label="Show another inspiration"
            title="Show another"
            className="text-muted-foreground"
          >
            <RefreshCw />
          </Button>
        }
      />

      <CardContent className="flex flex-1 flex-col gap-3">
        <WidgetTabs
          label="Inspiration category"
          value={state.category}
          items={categories}
          onChange={(category) =>
            setState((current) => ({ ...current, category }))
          }
        />

        <div className="flex flex-1 flex-col justify-between gap-5">
          <p className="text-[0.95rem] leading-relaxed font-medium tracking-tight text-balance">
            {item.text}
          </p>

          <div className="flex items-end justify-between gap-3">
            <p className="text-xs text-muted-foreground">{item.note}</p>
          </div>
        </div>
      </CardContent>
    </WidgetCard>
  )
}

export { InspirationWidget }
