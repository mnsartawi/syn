"use client"

import { useEffect, useState } from "react"

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    const initial = window.setTimeout(() => setNow(new Date()), 0)
    const timer = window.setInterval(() => setNow(new Date()), intervalMs)

    return () => {
      window.clearTimeout(initial)
      window.clearInterval(timer)
    }
  }, [intervalMs])

  return now
}
