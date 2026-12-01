"use client"

import Image from "next/image"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import { isHttpUrl, isRecord } from "@/lib/widget-helpers"

import { WidgetCard } from "./widget-card"
import { WidgetStatus } from "./widget-ui"

type Photo = {
  src: string
  title: string
  alt: string
  description: string
  artist: string
  license: string
  filePage: string
}

function readPhoto(value: unknown): Photo | null {
  if (!isRecord(value) || !isRecord(value.image)) return null

  const image = value.image
  const thumbnail = isRecord(image.thumbnail) ? image.thumbnail : null
  const original = isRecord(image.image) ? image.image : null
  const src =
    thumbnail && typeof thumbnail.source === "string"
      ? thumbnail.source
      : original && typeof original.source === "string"
        ? original.source
        : null

  if (!src || !isHttpUrl(src)) return null

  const filePage =
    typeof image.file_page === "string" && isHttpUrl(image.file_page)
      ? image.file_page
      : "https://commons.wikimedia.org"
  const title =
    typeof image.title === "string"
      ? image.title.replace(/^File:/, "")
      : "Photo of the day"
  const description =
    isRecord(image.description) && typeof image.description.text === "string"
      ? image.description.text
      : ""
  const artist =
    isRecord(image.artist) && typeof image.artist.text === "string"
      ? image.artist.text
      : "Wikimedia Commons"
  const license =
    isRecord(image.license) && typeof image.license.type === "string"
      ? image.license.type
      : "Wikimedia"

  return {
    src,
    title,
    alt: description || title,
    description,
    artist: artist.replace(/\.$/, ""),
    license,
    filePage,
  }
}

function PhotoWidget() {
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading")
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const date = new Date()
    const path = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("/")

    fetch(`https://api.wikimedia.org/feed/v1/wikipedia/en/featured/${path}`, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then((response) => {
        if (!response.ok) throw new Error("Photo feed is unavailable.")
        return response.json() as Promise<unknown>
      })
      .then((data) => {
        if (controller.signal.aborted) return

        const nextPhoto = readPhoto(data)
        if (!nextPhoto) throw new Error("No featured photo today.")

        setPhoto(nextPhoto)
        setStatus("ready")
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error")
      })

    return () => controller.abort()
  }, [refreshKey])

  function retry() {
    setStatus("loading")
    setPhoto(null)
    setRefreshKey((current) => current + 1)
  }

  return (
    <WidgetCard className="gap-3">
      <CardContent className="flex flex-1 flex-col gap-2">
        {status === "loading" ? (
          <div className="flex flex-1 flex-col gap-2">
            <div className="aspect-[16/10] w-full rounded-xl bg-muted/50 motion-safe:animate-pulse" />
            <div className="h-2.5 w-2/3 rounded-full bg-muted/50 motion-safe:animate-pulse" />
            <div className="h-2 w-1/3 rounded-full bg-muted/35 motion-safe:animate-pulse" />
          </div>
        ) : status === "error" || !photo ? (
          <WidgetStatus
            title="Today's photo is hiding"
            description="The daily image could not be loaded. Try again in a moment."
            action={
              <Button type="button" size="xs" variant="outline" onClick={retry}>
                Try again
              </Button>
            }
            tone="error"
            className="py-6"
          />
        ) : (
          <>
            <a
              href={photo.filePage}
              target="_blank"
              rel="noreferrer"
              className="group/photo relative block aspect-[16/10] w-full overflow-hidden rounded-xl bg-muted/40"
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(min-width: 1280px) 480px, (min-width: 768px) 50vw, 100vw"
                className="object-cover transition-transform duration-700 ease-out group-hover/photo:scale-[1.005] motion-reduce:transition-none motion-reduce:group-hover/photo:scale-100"
              />
            </a>

            <p className="line-clamp-3 translate-y-1 text-xs text-muted-foreground">
              {photo.description || photo.title}
            </p>
          </>
        )}
      </CardContent>
    </WidgetCard>
  )
}

export { PhotoWidget }
