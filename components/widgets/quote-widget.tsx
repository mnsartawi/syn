"use client"

import { Quote } from "lucide-react"
import { useEffect, useState } from "react"

import { CardContent } from "@/components/ui/card"
import { dayIndex } from "@/lib/widget-helpers"

import { WidgetCard, WidgetHeader } from "./widget-card"

const quotes = [
  {
    text: "The only way to do great work is to love what you do.",
    author: "Steve Jobs",
  },
  {
    text: "The best way to predict the future is to create it.",
    author: "Peter Drucker",
  },
  {
    text: "Whether you think you can or think you can't, you're right.",
    author: "Henry Ford",
  },
  {
    text: "The journey of a thousand miles begins with one step.",
    author: "Lao Tzu",
  },
  {
    text: "Not all those who wander are lost.",
    author: "J.R.R. Tolkien",
  },
  {
    text: "It is never too late to be what you might have been.",
    author: "George Eliot",
  },
  {
    text: "The unexamined life is not worth living.",
    author: "Socrates",
  },
  {
    text: "Excellence is not an act, but a habit.",
    author: "Will Durant",
  },
  {
    text: "Happiness is not something ready made. It comes from your own actions.",
    author: "Dalai Lama",
  },
  {
    text: "The greatest glory in living lies not in never falling, but in rising every time we fall.",
    author: "Nelson Mandela",
  },
  {
    text: "You miss 100% of the shots you don't take.",
    author: "Wayne Gretzky",
  },
  {
    text: "The future belongs to those who believe in the beauty of their dreams.",
    author: "Eleanor Roosevelt",
  },
  {
    text: "I have not failed. I've just found 10,000 ways that won't work.",
    author: "Thomas Edison",
  },
  {
    text: "A room without books is like a body without a soul.",
    author: "Cicero",
  },
  {
    text: "It does not matter how slowly you go as long as you do not stop.",
    author: "Confucius",
  },
  {
    text: "Life is what happens when you're busy making other plans.",
    author: "John Lennon",
  },
  {
    text: "In the middle of difficulty lies opportunity.",
    author: "Albert Einstein",
  },
  {
    text: "Do what you can, with what you have, where you are.",
    author: "Theodore Roosevelt",
  },
  {
    text: "Stay hungry, stay foolish.",
    author: "Stewart Brand",
  },
  {
    text: "Simplicity is the soul of efficiency.",
    author: "Austin Freeman",
  },
  {
    text: "What you do makes a difference, and you have to decide what kind of difference you want to make.",
    author: "Jane Goodall",
  },
  {
    text: "The best time to plant a tree was 20 years ago. The second best time is now.",
    author: "Chinese Proverb",
  },
  {
    text: "The way to get started is to quit talking and begin doing.",
    author: "Walt Disney",
  },
  {
    text: "You are never too old to set another goal or to dream a new dream.",
    author: "C.S. Lewis",
  },
  {
    text: "Not everything that is faced can be changed, but nothing can be changed until it is faced.",
    author: "James Baldwin",
  },
  {
    text: "Creativity is intelligence having fun.",
    author: "Albert Einstein",
  },
]

function QuoteWidget() {
  const [today, setToday] = useState<number | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setToday(dayIndex()), 0)
    return () => window.clearTimeout(timer)
  }, [])

  const quote =
    quotes[(((today ?? 0) % quotes.length) + quotes.length) % quotes.length]

  return (
    <WidgetCard className="gap-4">
      <WidgetHeader icon={Quote} title="Quote of the day" />

      <CardContent className="flex flex-1 flex-col justify-between gap-5">
        <blockquote className="text-[0.95rem] leading-relaxed font-medium tracking-tight text-balance">
          “{quote.text}”
        </blockquote>

        <footer className="flex items-end justify-between gap-3">
          <p className="text-xs text-muted-foreground">— {quote.author}</p>
          <Quote
            className="size-4 flex-none text-muted-foreground/25"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        </footer>
      </CardContent>
    </WidgetCard>
  )
}

export { QuoteWidget }
