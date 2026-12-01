"use client"

import { useEffect, useState } from "react"

type Normalizer<T> = (value: unknown) => T | null

/**
 * Loads JSON state from localStorage after hydration and writes it back on
 * every change. The normalizer keeps stale or malformed data from crashing a
 * widget.
 */
export function usePersistentState<T>(
  key: string,
  initialValue: T,
  normalize: Normalizer<T>
) {
  const [value, setValue] = useState<T>(initialValue)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(key)
        if (stored !== null) {
          const next = normalize(JSON.parse(stored))
          if (next !== null) setValue(next)
        }
      } catch {
        // Ignore unreadable or malformed local data.
      }
      setHydrated(true)
    }, 0)

    return () => window.clearTimeout(timer)
  }, [key, normalize])

  useEffect(() => {
    if (!hydrated) return

    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage can be unavailable in private or restricted contexts.
    }
  }, [hydrated, key, value])

  return [value, setValue, hydrated] as const
}
