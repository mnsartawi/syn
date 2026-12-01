"use client"

import Image from "next/image"
import {
  ChartCandlestick,
  LoaderCircle,
  Plus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react"
import { useEffect, useState } from "react"
import type { FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { usePersistentState } from "@/hooks/use-persistent-state"
import { isRecord } from "@/lib/widget-helpers"
import { cn } from "@/lib/utils"

import { WidgetCard, WidgetHeader } from "./widget-card"
import { WidgetSkeleton, WidgetStatus } from "./widget-ui"

const STORAGE_KEY = "syn:market-widget"
const SYMBOL_PATTERN = /^[A-Z0-9^.=-]{1,16}$/
const MAX_SYMBOLS = 8

type MarketConfig = { symbols: string[] }

type MarketQuote = {
  symbol: string
  name: string
  price: number
  changePercent: number | null
  currency: string
  exchange: string
  marketTime: number | null
}

const defaultConfig: MarketConfig = {
  symbols: ["BTC-USD", "ETH-USD", "AAPL"],
}

const suggestions = [
  "AAPL",
  "MSFT",
  "NVDA",
  "TSLA",
  "GOOGL",
  "AMZN",
  "BTC-USD",
  "ETH-USD",
  "^GSPC",
  "EURUSD=X",
]

function readMarketConfig(value: unknown): MarketConfig | null {
  if (!isRecord(value) || !Array.isArray(value.symbols)) return null

  const symbols = [
    ...new Set(
      value.symbols.flatMap((symbol) => {
        if (typeof symbol !== "string") return []
        const normalized = symbol.trim().toUpperCase()
        return SYMBOL_PATTERN.test(normalized) ? [normalized] : []
      })
    ),
  ].slice(0, MAX_SYMBOLS)

  return { symbols }
}

function readQuote(value: unknown): MarketQuote | null {
  if (
    !isRecord(value) ||
    typeof value.symbol !== "string" ||
    typeof value.price !== "number" ||
    !Number.isFinite(value.price)
  ) {
    return null
  }

  return {
    symbol: value.symbol,
    name: typeof value.name === "string" ? value.name : value.symbol,
    price: value.price,
    changePercent:
      typeof value.changePercent === "number" &&
      Number.isFinite(value.changePercent)
        ? value.changePercent
        : null,
    currency: typeof value.currency === "string" ? value.currency : "USD",
    exchange: typeof value.exchange === "string" ? value.exchange : "",
    marketTime:
      typeof value.marketTime === "number" && Number.isFinite(value.marketTime)
        ? value.marketTime
        : null,
  }
}

function formatPrice(value: number, currency: string) {
  const digits = value >= 1_000 ? 0 : value >= 1 ? 2 : 4

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value)
  } catch {
    return `${currency} ${value.toLocaleString("en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    })}`
  }
}

function formatPercent(value: number | null) {
  if (value === null) return "—"
  return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`
}

function MarketWidget() {
  const [config, setConfig, hydrated] = usePersistentState(
    STORAGE_KEY,
    defaultConfig,
    readMarketConfig
  )
  const [quotes, setQuotes] = useState<MarketQuote[]>([])
  const [failed, setFailed] = useState<string[]>([])
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [error, setError] = useState("")
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const [formError, setFormError] = useState("")

  useEffect(() => {
    if (!hydrated || config.symbols.length === 0) return

    const controller = new AbortController()

    async function load() {
      try {
        const response = await fetch(
          `/api/market?symbols=${encodeURIComponent(config.symbols.join(","))}`,
          { signal: controller.signal, cache: "no-store" }
        )

        if (!response.ok) {
          throw new Error("Market quotes are unavailable right now.")
        }

        const payload: unknown = await response.json()
        if (!isRecord(payload) || !Array.isArray(payload.quotes)) {
          throw new Error("Market data came back in an unexpected shape.")
        }

        const nextQuotes = payload.quotes.flatMap((quote) => {
          const parsed = readQuote(quote)
          return parsed ? [parsed] : []
        })

        if (nextQuotes.length === 0) {
          throw new Error("No quotes could be loaded for these symbols.")
        }

        if (controller.signal.aborted) return

        setQuotes(nextQuotes)
        setFailed(
          Array.isArray(payload.failed)
            ? payload.failed.filter(
                (symbol): symbol is string => typeof symbol === "string"
              )
            : []
        )
        setUpdatedAt(
          typeof payload.updatedAt === "number" ? payload.updatedAt : Date.now()
        )
        setError("")
        setStatus("ready")
      } catch (reason) {
        if (controller.signal.aborted) return

        setQuotes([])
        setFailed([])
        setError(
          reason instanceof Error
            ? reason.message
            : "Market quotes are unavailable right now."
        )
        setStatus("error")
      }
    }

    load()

    return () => controller.abort()
  }, [config.symbols, hydrated, refreshKey])

  function updateSymbols(symbols: string[]) {
    setQuotes([])
    setFailed([])
    setUpdatedAt(null)
    setError("")
    setStatus(symbols.length === 0 ? "ready" : "loading")
    setConfig({ symbols })
  }

  function trackSymbol(value: string) {
    const symbol = value.trim().toUpperCase()

    if (!SYMBOL_PATTERN.test(symbol)) {
      setFormError("Use a ticker like AAPL, BTC-USD, or ^GSPC.")
      return false
    }

    if (config.symbols.includes(symbol)) {
      setFormError("That symbol is already on your list.")
      return false
    }

    if (config.symbols.length >= MAX_SYMBOLS) {
      setFormError(`You can track up to ${MAX_SYMBOLS} symbols.`)
      return false
    }

    setFormError("")
    updateSymbols([...config.symbols, symbol])
    return true
  }

  function addSymbol(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (trackSymbol(draft)) setDraft("")
  }

  function removeSymbol(symbol: string) {
    setFormError("")
    updateSymbols(config.symbols.filter((item) => item !== symbol))
  }

  function refresh() {
    if (status === "loading") return

    setStatus("loading")
    setRefreshKey((current) => current + 1)
  }

  const availableSuggestions = suggestions.filter(
    (symbol) => !config.symbols.includes(symbol)
  )
  const updatedLabel = updatedAt
    ? new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(updatedAt))
    : null

  return (
    <>
      <WidgetCard className="gap-3">
        <WidgetHeader
          icon={ChartCandlestick}
          title="Markets"
          action={
            <div className="flex items-center gap-0.5">
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                onClick={refresh}
                disabled={status === "loading" || config.symbols.length === 0}
                aria-label="Refresh market quotes"
                className="text-muted-foreground"
              >
                {status === "loading" ? (
                  <LoaderCircle className="motion-safe:animate-spin" />
                ) : (
                  <RefreshCw />
                )}
              </Button>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                onClick={() => setDialogOpen(true)}
                aria-label="Manage tracked assets"
                className="text-muted-foreground"
              >
                <Plus />
              </Button>
            </div>
          }
        />

        <CardContent className="flex flex-1 flex-col gap-2">
          {hydrated && config.symbols.length === 0 ? (
            <WidgetStatus
              icon={ChartCandlestick}
              title="No symbols yet"
              description="Track a stock, index, or crypto pair to see its latest price."
              action={
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => setDialogOpen(true)}
                >
                  Track an asset
                </Button>
              }
              className="py-5"
            />
          ) : status === "loading" ? (
            <WidgetSkeleton rows={4} className="py-1" />
          ) : status === "error" ? (
            <WidgetStatus
              title="Markets are quiet"
              description={error}
              action={
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={refresh}
                >
                  Try again
                </Button>
              }
              tone="error"
              className="py-5"
            />
          ) : quotes.length === 0 ? (
            <WidgetStatus
              icon={ChartCandlestick}
              title="No quotes right now"
              description="These symbols did not return a price. Try refreshing in a moment."
              action={
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={refresh}
                >
                  Try again
                </Button>
              }
              className="py-5"
            />
          ) : (
            <ul
              data-lenis-prevent=""
              className="-mx-2 max-h-52 space-y-0.5 overflow-y-auto overscroll-contain pr-1"
            >
              {quotes.map((quote) => {
                const up =
                  quote.changePercent !== null && quote.changePercent > 0
                const down =
                  quote.changePercent !== null && quote.changePercent < 0
                const Trend = up ? TrendingUp : down ? TrendingDown : null

                return (
                  <li
                    key={quote.symbol}
                    className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/30"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium tracking-tight">
                        {quote.symbol}
                      </p>
                      <p className="truncate text-[0.65rem] text-muted-foreground">
                        {quote.name}
                        {quote.exchange ? ` · ${quote.exchange}` : ""}
                      </p>
                    </div>

                    <div className="flex-none text-right">
                      <p className="text-sm leading-tight font-medium tabular-nums">
                        {formatPrice(quote.price, quote.currency)}
                      </p>
                      <p
                        className={cn(
                          "flex items-center justify-end gap-0.5 text-[0.65rem] tabular-nums",
                          up
                            ? "text-emerald-600 dark:text-emerald-400"
                            : down
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-muted-foreground"
                        )}
                      >
                        {Trend ? (
                          <Trend
                            className="size-2.5"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        ) : null}
                        {formatPercent(quote.changePercent)}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          {status === "ready" && failed.length > 0 ? (
            <p className="text-[0.62rem] leading-relaxed text-muted-foreground">
              Could not load {failed.join(", ")}. The symbol may be invalid or
              temporarily unavailable.
            </p>
          ) : null}

          {quotes.length > 0 ? (
            <div className="mt-auto flex items-center justify-between gap-2 text-[0.6rem] text-muted-foreground/70">
              <span className="inline-flex translate-x-0.5 items-center gap-1.5">
                <Image
                  src="/logos/yahoo.ico"
                  alt=""
                  width={12}
                  height={12}
                  unoptimized
                  className="size-3 object-contain"
                />
                Yahoo Finance
              </span>
              {updatedLabel ? <span>Updated {updatedLabel}</span> : null}
            </div>
          ) : null}
        </CardContent>
      </WidgetCard>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) setFormError("")
        }}
      >
        <DialogContent className="gap-0 overflow-hidden rounded-2xl p-0 duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] sm:max-w-[23rem] data-open:zoom-in-[0.98] data-closed:zoom-out-[0.98]">
          <DialogHeader className="gap-1 px-4 pt-4 pr-10 pb-3">
            <DialogTitle className="text-sm">Track assets</DialogTitle>
            <DialogDescription className="text-xs">
              Add up to eight tickers. Quotes are delayed.
            </DialogDescription>
          </DialogHeader>

          <div className="px-4 pb-3">
            <form onSubmit={addSymbol} className="flex items-start gap-1.5">
              <Input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Symbol, e.g. NVDA"
                aria-label="Asset symbol"
                aria-invalid={Boolean(formError)}
                maxLength={16}
                className="h-8 border-0 bg-muted/35 px-2.5 text-sm uppercase shadow-none focus-visible:ring-2 focus-visible:ring-ring/25"
              />
              <Button
                type="submit"
                size="icon-sm"
                aria-label="Track symbol"
                disabled={!draft.trim() || config.symbols.length >= MAX_SYMBOLS}
              >
                <Plus />
              </Button>
            </form>

            {formError ? (
              <p className="mt-1.5 text-[0.65rem] text-destructive">
                {formError}
              </p>
            ) : null}

            <ul className="mt-3 space-y-1">
              {config.symbols.length === 0 ? (
                <li className="py-2 text-center text-xs text-muted-foreground">
                  No assets tracked yet.
                </li>
              ) : (
                config.symbols.map((symbol) => {
                  const quote = quotes.find((item) => item.symbol === symbol)

                  return (
                    <li
                      key={symbol}
                      className="flex items-center gap-2 rounded-lg bg-muted/30 px-2 py-1.5"
                    >
                      <span className="text-sm font-medium">{symbol}</span>
                      <span className="min-w-0 flex-1 truncate text-[0.62rem] text-muted-foreground">
                        {quote?.name ?? ""}
                      </span>
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        onClick={() => removeSymbol(symbol)}
                        aria-label={`Stop tracking ${symbol}`}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <X />
                      </Button>
                    </li>
                  )
                })
              )}
            </ul>

            {availableSuggestions.length > 0 &&
            config.symbols.length < MAX_SYMBOLS ? (
              <div className="mt-3">
                <p className="text-[0.62rem] tracking-[0.08em] text-muted-foreground uppercase">
                  Quick add
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {availableSuggestions.map((symbol) => (
                    <button
                      key={symbol}
                      type="button"
                      onClick={() => trackSymbol(symbol)}
                      className="rounded-md bg-muted/50 px-2 py-1 text-[0.68rem] font-medium transition-colors hover:bg-muted hover:text-foreground"
                    >
                      {symbol}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-3 border-t bg-muted/30 px-3 py-2">
            <p className="text-[0.7rem] text-muted-foreground">
              {config.symbols.length} of {MAX_SYMBOLS} tracked
            </p>
            <DialogClose render={<Button size="sm" />}>Done</DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export { MarketWidget }
