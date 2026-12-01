import type { LucideIcon } from "lucide-react"
import type { AriaAttributes, ComponentType, ReactNode } from "react"

import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

function WidgetCard({
  className,
  ...props
}: React.ComponentProps<typeof Card>) {
  return (
    <Card
      className={cn(
        "group/widget relative h-fit gap-4 overflow-hidden rounded-[1.5rem] border border-border/50 bg-card/60 py-5 ring-0 backdrop-blur-xl",
        "shadow-[inset_0_1px_0_0_rgb(255_255_255/0.06),0_1px_2px_rgba(0,0,0,0.04)]",
        "before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:-z-10 before:h-28 before:bg-gradient-to-b before:from-foreground/[0.045] before:to-transparent",
        "transition-[border-color,background-color,box-shadow,transform] duration-300 ease-out [--card-spacing:--spacing(5)]",
        "3hover:border-foreground/15 hover:bg-card/80 hover:shadow-[inset_0_1px_0_0_rgb(255_255_255/0.09),0_16px_40px_-16px_rgba(0,0,0,0.25)]",
        "motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        className
      )}
      {...props}
    />
  )
}

function WidgetHeader({
  icon: Icon,
  title,
  action,
  className,
}: {
  icon:
    | LucideIcon
    | ComponentType<{
        className?: string
        strokeWidth?: number
        "aria-hidden"?: AriaAttributes["aria-hidden"]
      }>
  title: ReactNode
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex h-8 items-center justify-between gap-3 px-(--card-spacing)",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-2 text-foreground/70 transition-colors duration-300 group-hover/widget:text-foreground">
        <Icon
          className="size-[1.1rem] flex-none"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <h2 className="min-w-0 truncate text-sm font-medium tracking-tight">
          {title}
        </h2>
      </div>
      {action ? (
        <div className="widget-header-action flex-none">{action}</div>
      ) : null}
    </div>
  )
}

export { WidgetCard, WidgetHeader }
