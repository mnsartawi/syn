import { CircleAlert } from "lucide-react"
import type { ComponentType, ReactNode } from "react"

import { cn } from "@/lib/utils"

type IconComponent = ComponentType<{
  className?: string
  strokeWidth?: number
  "aria-hidden"?: boolean
}>

function WidgetTabs<T extends string>({
  label,
  value,
  items,
  onChange,
  className,
}: {
  label: string
  value: T
  items: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  className?: string
}) {
  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.value === value)
  )

  return (
    <div
      role="group"
      aria-label={label}
      className={cn("rounded-lg bg-muted/40 p-0.5", className)}
    >
      <div className="relative flex">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 rounded-md bg-background shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{
            width: `${100 / items.length}%`,
            transform: `translateX(${activeIndex * 100}%)`,
          }}
        />
        {items.map((item) => {
          const active = item.value === value

          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(item.value)}
              className={cn(
                "relative z-10 min-w-0 flex-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-200",
                active
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function WidgetSkeleton({
  rows = 3,
  className,
}: {
  rows?: number
  className?: string
}) {
  const widths = ["w-3/4", "w-11/12", "w-2/3", "w-4/5", "w-1/2"]

  return (
    <div aria-hidden="true" className={cn("space-y-2.5", className)}>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="space-y-1.5">
          <div
            className={cn(
              "h-2.5 rounded-full bg-muted/70 motion-safe:animate-pulse",
              widths[index % widths.length]
            )}
          />
          <div className="h-2 w-1/3 rounded-full bg-muted/40 motion-safe:animate-pulse" />
        </div>
      ))}
    </div>
  )
}

function WidgetStatus({
  icon: Icon = CircleAlert,
  title,
  description,
  action,
  tone = "muted",
  className,
}: {
  icon?: IconComponent
  title: string
  description?: string
  action?: ReactNode
  tone?: "muted" | "error"
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-2 px-2 py-6 text-center",
        className
      )}
    >
      <Icon
        className={cn(
          "size-5",
          tone === "error" ? "text-destructive/80" : "text-muted-foreground/60"
        )}
        strokeWidth={1.5}
        aria-hidden
      />
      <div className="max-w-56">
        <p className="text-sm font-medium">{title}</p>
        {description ? (
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  )
}

export { WidgetSkeleton, WidgetStatus, WidgetTabs }
