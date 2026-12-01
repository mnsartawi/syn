"use client"

import { Check, ImagePlus, Pencil, Sparkles, X } from "lucide-react"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

import { WidgetCard } from "./widget-card"

const STORAGE_KEY = "syn:custom-widget"
const MAX_IMAGE_BYTES = 750_000

type CustomWidgetData = {
  title: string
  body: string
  icon: string
  iconSize: number
  iconFit: "cover" | "contain"
  iconPositionX: number
  iconPositionY: number
  image: string
  imageWidth: number
  imageHeight: number
  imageFit: "cover" | "contain"
  imagePositionX: number
  imagePositionY: number
}

const defaultData: CustomWidgetData = {
  title: "Custom widget",
  body: "Use this space for a reminder, a quote, a tiny dashboard, or anything else you want on your page.",
  icon: "",
  iconSize: 18,
  iconFit: "contain",
  iconPositionX: 50,
  iconPositionY: 50,
  image: "",
  imageWidth: 100,
  imageHeight: 176,
  imageFit: "cover",
  imagePositionX: 50,
  imagePositionY: 50,
}

function boundedNumber(
  value: unknown,
  fallback: number,
  min: number,
  max: number
) {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback
}

function isImageSource(value: unknown): value is string {
  if (typeof value !== "string") return false
  if (/^data:image\/(png|jpe?g|gif|webp|svg\+xml);base64,/i.test(value)) {
    return true
  }

  try {
    return ["http:", "https:"].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

function readData(value: string | null): CustomWidgetData {
  if (!value) return defaultData

  try {
    const parsed: unknown = JSON.parse(value)
    if (typeof parsed !== "object" || parsed === null) return defaultData

    const stored = parsed as Partial<CustomWidgetData>
    return {
      title:
        typeof stored.title === "string" ? stored.title : defaultData.title,
      body: typeof stored.body === "string" ? stored.body : defaultData.body,
      icon: isImageSource(stored.icon) ? stored.icon : "",
      iconSize: boundedNumber(stored.iconSize, 18, 12, 32),
      iconFit: stored.iconFit === "cover" ? "cover" : "contain",
      iconPositionX: boundedNumber(stored.iconPositionX, 50, 0, 100),
      iconPositionY: boundedNumber(stored.iconPositionY, 50, 0, 100),
      image: isImageSource(stored.image) ? stored.image : "",
      imageWidth: boundedNumber(stored.imageWidth, 100, 25, 100),
      imageHeight: boundedNumber(stored.imageHeight, 176, 80, 400),
      imageFit: stored.imageFit === "contain" ? "contain" : "cover",
      imagePositionX: boundedNumber(stored.imagePositionX, 50, 0, 100),
      imagePositionY: boundedNumber(stored.imagePositionY, 50, 0, 100),
    }
  } catch {
    return defaultData
  }
}

function readImageFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Choose an image file."))
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      reject(new Error("Images must be smaller than 750 KB."))
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result)
      else reject(new Error("That image could not be read."))
    }
    reader.onerror = () => reject(new Error("That image could not be read."))
    reader.readAsDataURL(file)
  })
}

function CustomWidget() {
  const [data, setData] = useState(defaultData)
  const [draft, setDraft] = useState(defaultData)
  const [editing, setEditing] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [fileError, setFileError] = useState("")

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = readData(window.localStorage.getItem(STORAGE_KEY))
      setData(stored)
      setDraft(stored)
      setHydrated(true)
    }, 0)

    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (hydrated) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    }
  }, [data, hydrated])

  function startEditing() {
    setDraft(data)
    setFileError("")
    setEditing(true)
  }

  function cancelEditing() {
    setDraft(data)
    setFileError("")
    setEditing(false)
  }

  function saveEditing() {
    setData({
      title: draft.title.trim() || defaultData.title,
      body: draft.body.trim(),
      icon: draft.icon,
      iconSize: draft.iconSize,
      iconFit: draft.iconFit,
      iconPositionX: draft.iconPositionX,
      iconPositionY: draft.iconPositionY,
      image: draft.image,
      imageWidth: draft.imageWidth,
      imageHeight: draft.imageHeight,
      imageFit: draft.imageFit,
      imagePositionX: draft.imagePositionX,
      imagePositionY: draft.imagePositionY,
    })
    setEditing(false)
  }

  async function updateImage(field: "icon" | "image", file?: File) {
    if (!file) return
    setFileError("")
    try {
      const source = await readImageFile(file)
      setDraft((current) => ({ ...current, [field]: source }))
    } catch (error) {
      setFileError(
        error instanceof Error ? error.message : "That image could not be read."
      )
    }
  }

  const headerData = editing ? draft : data

  return (
    <WidgetCard>
      <div className="flex h-8 items-center justify-between gap-3 px-(--card-spacing)">
        <div className="flex min-w-0 items-center gap-2 text-foreground/70 transition-colors duration-300 group-hover/widget:text-foreground">
          {headerData.icon ? (
            <img
              src={headerData.icon}
              alt=""
              className="flex-none rounded-sm"
              style={{
                width: `${headerData.iconSize}px`,
                height: `${headerData.iconSize}px`,
                objectFit: headerData.iconFit,
                objectPosition: `${headerData.iconPositionX}% ${headerData.iconPositionY}%`,
              }}
            />
          ) : (
            <Sparkles
              className="size-[1.1rem] flex-none"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
          <h2 className="min-w-0 truncate text-sm font-medium tracking-tight">
            {headerData.title}
          </h2>
        </div>
        <div className="widget-header-action flex-none">
          {editing ? (
            <div className="flex items-center gap-1">
              <Button
                size="icon-xs"
                variant="ghost"
                className="text-muted-foreground"
                onClick={cancelEditing}
                aria-label="Cancel editing"
              >
                <X />
              </Button>
              <Button
                size="icon-xs"
                onClick={saveEditing}
                aria-label="Save custom widget"
              >
                <Check />
              </Button>
            </div>
          ) : (
            <Button
              size="icon-xs"
              variant="ghost"
              className="text-muted-foreground"
              onClick={startEditing}
              aria-label="Edit custom widget"
            >
              <Pencil />
            </Button>
          )}
        </div>
      </div>

      {editing ? (
        <CardContent className="flex flex-1 flex-col gap-2">
          <Input
            autoFocus
            value={draft.title}
            onChange={(event) =>
              setDraft((current) => ({ ...current, title: event.target.value }))
            }
            maxLength={40}
            placeholder="Widget title"
            aria-label="Custom widget title"
            className="h-8 border-0 bg-muted/40 px-2.5 font-medium shadow-none focus-visible:ring-2 focus-visible:ring-ring/25"
          />
          <Textarea
            value={draft.body}
            onChange={(event) =>
              setDraft((current) => ({ ...current, body: event.target.value }))
            }
            placeholder="Write a description…"
            aria-label="Custom widget description"
            className="min-h-20 flex-1 resize-y rounded-xl border-0 bg-muted/40 px-2.5 py-2 text-sm shadow-none focus-visible:ring-2 focus-visible:ring-ring/25"
          />

          <div className="grid grid-cols-2 gap-2">
            <label className="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-border/60 bg-muted/25 px-2.5 py-2 text-xs text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground">
              {draft.icon ? (
                <img
                  src={draft.icon}
                  alt=""
                  className="size-5 rounded-sm object-contain"
                />
              ) : (
                <Sparkles className="size-4 flex-none" aria-hidden="true" />
              )}
              <span className="min-w-0 flex-1 truncate">
                {draft.icon ? "Replace icon" : "Upload icon"}
              </span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label="Upload a custom widget icon"
                onChange={(event) => {
                  void updateImage("icon", event.target.files?.[0])
                  event.target.value = ""
                }}
              />
            </label>

            <label className="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-border/60 bg-muted/25 px-2.5 py-2 text-xs text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground">
              {draft.image ? (
                <img
                  src={draft.image}
                  alt=""
                  className="size-5 rounded object-cover"
                />
              ) : (
                <ImagePlus className="size-4 flex-none" aria-hidden="true" />
              )}
              <span className="min-w-0 flex-1 truncate">
                {draft.image ? "Replace image" : "Add image"}
              </span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label="Add an image to the custom widget description"
                onChange={(event) => {
                  void updateImage("image", event.target.files?.[0])
                  event.target.value = ""
                }}
              />
            </label>
          </div>
          {draft.icon ? (
            <div className="flex items-center gap-3 rounded-xl border border-border/50 p-2">
              <div className="flex size-12 flex-none items-center justify-center overflow-hidden rounded-lg">
                <img
                  src={draft.icon}
                  alt=""
                  style={{
                    width: `${draft.iconSize}px`,
                    height: `${draft.iconSize}px`,
                    objectFit: draft.iconFit,
                    objectPosition: `${draft.iconPositionX}% ${draft.iconPositionY}%`,
                  }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="w-10 flex-none">Size</span>
                  <input
                    type="range"
                    min={12}
                    max={32}
                    value={draft.iconSize}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        iconSize: Number(event.target.value),
                      }))
                    }
                    aria-label="Custom icon size"
                    className="min-w-0 flex-1 accent-primary"
                  />
                  <span className="w-8 text-right tabular-nums">
                    {draft.iconSize}px
                  </span>
                </label>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">Crop</span>
                  <div className="flex rounded-lg bg-muted p-0.5">
                    {(["contain", "cover"] as const).map((fit) => (
                      <button
                        key={fit}
                        type="button"
                        aria-pressed={draft.iconFit === fit}
                        onClick={() =>
                          setDraft((current) => ({ ...current, iconFit: fit }))
                        }
                        className={`rounded-md px-2 py-1 text-xs transition-colors ${
                          draft.iconFit === fit
                            ? "bg-background text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {fit === "contain" ? "Fit" : "Fill"}
                      </button>
                    ))}
                  </div>
                </div>
                {draft.iconFit === "cover" ? (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <label className="flex items-center gap-1.5 text-[0.65rem] text-muted-foreground">
                      <span>X</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={draft.iconPositionX}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            iconPositionX: Number(event.target.value),
                          }))
                        }
                        aria-label="Icon horizontal crop position"
                        className="min-w-0 flex-1 accent-primary"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 text-[0.65rem] text-muted-foreground">
                      <span>Y</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={draft.iconPositionY}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            iconPositionY: Number(event.target.value),
                          }))
                        }
                        aria-label="Icon vertical crop position"
                        className="min-w-0 flex-1 accent-primary"
                      />
                    </label>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
          {fileError ? (
            <p className="text-xs text-destructive" role="alert">
              {fileError}
            </p>
          ) : null}
          {draft.image ? (
            <div className="flex flex-col items-start rounded-xl border border-border/50 p-2">
              <img
                src={draft.image}
                alt=""
                className="max-w-full rounded-lg border border-border/40"
                style={{
                  width: `${draft.imageWidth}%`,
                  height: `${draft.imageHeight}px`,
                  objectFit: draft.imageFit,
                  objectPosition: `${draft.imagePositionX}% ${draft.imagePositionY}%`,
                }}
              />
              <div className="mt-2 flex w-full items-center justify-between text-xs">
                <span className="font-medium">Image fit</span>
                <div className="flex rounded-lg bg-muted p-0.5">
                  {(["cover", "contain"] as const).map((fit) => (
                    <button
                      key={fit}
                      type="button"
                      aria-pressed={draft.imageFit === fit}
                      onClick={() =>
                        setDraft((current) => ({ ...current, imageFit: fit }))
                      }
                      className={`rounded-md px-2 py-1 capitalize transition-colors ${
                        draft.imageFit === fit
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {fit === "cover" ? "Fill" : "Fit"}
                    </button>
                  ))}
                </div>
              </div>
              <label className="mt-2 flex w-full items-center gap-3 text-xs text-muted-foreground">
                <span className="w-12 flex-none">Width</span>
                <input
                  type="range"
                  min={25}
                  max={100}
                  step={1}
                  value={draft.imageWidth}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      imageWidth: Number(event.target.value),
                    }))
                  }
                  aria-label="Image width"
                  className="min-w-0 flex-1 accent-primary"
                />
                <span className="w-9 text-right tabular-nums">
                  {draft.imageWidth}%
                </span>
              </label>
              <label className="mt-2 flex w-full items-center gap-3 text-xs text-muted-foreground">
                <span className="w-12 flex-none">Height</span>
                <input
                  type="range"
                  min={80}
                  max={400}
                  step={4}
                  value={draft.imageHeight}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      imageHeight: Number(event.target.value),
                    }))
                  }
                  aria-label="Image height"
                  className="min-w-0 flex-1 accent-primary"
                />
                <span className="w-9 text-right tabular-nums">
                  {draft.imageHeight}px
                </span>
              </label>
              {draft.imageFit === "cover" ? (
                <>
                  <label className="mt-2 flex w-full items-center gap-3 text-xs text-muted-foreground">
                    <span className="w-12 flex-none">Crop X</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={draft.imagePositionX}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          imagePositionX: Number(event.target.value),
                        }))
                      }
                      aria-label="Horizontal crop position"
                      className="min-w-0 flex-1 accent-primary"
                    />
                    <span className="w-9 text-right tabular-nums">
                      {draft.imagePositionX}%
                    </span>
                  </label>
                  <label className="mt-2 flex w-full items-center gap-3 text-xs text-muted-foreground">
                    <span className="w-12 flex-none">Crop Y</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={draft.imagePositionY}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          imagePositionY: Number(event.target.value),
                        }))
                      }
                      aria-label="Vertical crop position"
                      className="min-w-0 flex-1 accent-primary"
                    />
                    <span className="w-9 text-right tabular-nums">
                      {draft.imagePositionY}%
                    </span>
                  </label>
                </>
              ) : null}
            </div>
          ) : null}
          {(draft.icon || draft.image) && (
            <div className="flex gap-3 text-xs">
              {draft.icon ? (
                <button
                  type="button"
                  className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  onClick={() =>
                    setDraft((current) => ({ ...current, icon: "" }))
                  }
                >
                  Remove icon
                </button>
              ) : null}
              {draft.image ? (
                <button
                  type="button"
                  className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  onClick={() =>
                    setDraft((current) => ({ ...current, image: "" }))
                  }
                >
                  Remove image
                </button>
              ) : null}
            </div>
          )}
          <p className="text-[0.65rem] text-muted-foreground">
            Uploaded images are saved in this browser. Each image must be under
            750 KB.
          </p>
        </CardContent>
      ) : (
        <CardContent className="flex flex-1 flex-col gap-2">
          {data.image ? (
            <img
              src={data.image}
              alt=""
              className="max-w-full rounded-xl border border-border/40"
              style={{
                width: `${data.imageWidth}%`,
                height: `${data.imageHeight}px`,
                objectFit: data.imageFit,
                objectPosition: `${data.imagePositionX}% ${data.imagePositionY}%`,
              }}
            />
          ) : null}
          {data.body ? (
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
              {data.body}
            </p>
          ) : (
            <p className="text-sm leading-relaxed text-muted-foreground">
              Nothing here yet. Use the edit button to add a description.
            </p>
          )}
        </CardContent>
      )}
    </WidgetCard>
  )
}

export { CustomWidget }
