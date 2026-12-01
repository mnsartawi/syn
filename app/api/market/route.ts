import { isRecord } from "@/lib/widget-helpers"

const SYMBOL_PATTERN = /^[A-Z0-9^.=-]{1,16}$/
const MAX_SYMBOLS = 8
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"

type MarketQuote = {
  symbol: string
  name: string
  price: number
  changePercent: number | null
  currency: string
  exchange: string
  marketTime: number | null
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}

function readString(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback
}

function readQuote(
  payload: unknown,
  fallbackSymbol: string
): MarketQuote | null {
  if (!isRecord(payload) || !isRecord(payload.chart)) return null

  const result = payload.chart.result
  if (!Array.isArray(result) || result.length === 0 || !isRecord(result[0])) {
    return null
  }

  const meta = isRecord(result[0].meta) ? result[0].meta : null
  if (!meta) return null

  const price = readNumber(meta.regularMarketPrice)
  if (price === null) return null

  const previousClose =
    readNumber(meta.chartPreviousClose) ?? readNumber(meta.previousClose)
  const reportedChange = readNumber(meta.regularMarketChangePercent)
  const changePercent =
    reportedChange ??
    (previousClose !== null && previousClose !== 0
      ? ((price - previousClose) / previousClose) * 100
      : null)

  return {
    symbol: readString(meta.symbol, fallbackSymbol).toUpperCase(),
    name: readString(meta.longName, readString(meta.shortName, fallbackSymbol)),
    price,
    changePercent,
    currency: readString(meta.currency, "USD"),
    exchange: readString(meta.exchangeName, ""),
    marketTime:
      readNumber(meta.regularMarketTime) !== null
        ? (readNumber(meta.regularMarketTime) as number) * 1_000
        : null,
  }
}

async function fetchQuote(symbol: string, signal: AbortSignal) {
  for (const host of ["query1.finance.yahoo.com", "query2.finance.yahoo.com"]) {
    try {
      const response = await fetch(
        `https://${host}/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1d`,
        {
          signal,
          cache: "no-store",
          headers: {
            Accept: "application/json",
            "Accept-Language": "en-US,en;q=0.9",
            "User-Agent": USER_AGENT,
          },
        }
      )

      if (!response.ok) continue

      return readQuote(await response.json(), symbol)
    } catch {
      if (signal.aborted) return null
    }
  }

  return null
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const symbols = [
    ...new Set(
      (searchParams.get("symbols") ?? "")
        .split(",")
        .map((symbol) => symbol.trim().toUpperCase())
        .filter((symbol) => SYMBOL_PATTERN.test(symbol))
    ),
  ].slice(0, MAX_SYMBOLS)

  if (symbols.length === 0) {
    return Response.json({ quotes: [], failed: [], updatedAt: Date.now() })
  }

  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(9_000)])
  const results = await Promise.allSettled(
    symbols.map((symbol) => fetchQuote(symbol, signal))
  )

  const quotes: MarketQuote[] = []
  const failed: string[] = []

  results.forEach((result, index) => {
    if (result.status === "fulfilled" && result.value) {
      quotes.push(result.value)
    } else {
      failed.push(symbols[index])
    }
  })

  quotes.sort(
    (first, second) =>
      symbols.indexOf(first.symbol) - symbols.indexOf(second.symbol)
  )

  return Response.json(
    { quotes, failed, updatedAt: Date.now() },
    {
      headers: {
        "Cache-Control": "public, max-age=30, stale-while-revalidate=120",
      },
    }
  )
}
