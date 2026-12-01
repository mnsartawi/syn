"use client"

import { useTheme } from "next-themes"
import { useEffect, useState } from "react"

import { AddWidgetDialog } from "@/components/widgets/add-widget-dialog"
import { defaultWidgetIds, type WidgetId } from "@/components/widgets/catalog"

export default function WidgetPickerPreview() {
  const { setTheme } = useTheme()
  const [open, setOpen] = useState(true)
  const [widgets, setWidgets] = useState<WidgetId[]>(defaultWidgetIds)
  const [metrics, setMetrics] = useState("")

  useEffect(() => {
    setTheme("light")
  }, [setTheme])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const element = document.querySelector('[data-slot="dialog-content"]')
      if (!element) {
        setMetrics("no dialog")
        return
      }
      const rect = element.getBoundingClientRect()
      const styles = window.getComputedStyle(element)
      setMetrics(
        `v3 left=${rect.left.toFixed(0)} top=${rect.top.toFixed(
          0
        )} width=${rect.width.toFixed(0)} height=${rect.height.toFixed(
          0
        )} vw=${window.innerWidth} vh=${
          window.innerHeight
        } cssW=${styles.width} maxW=${styles.maxWidth} minW=${
          styles.minWidth
        }`
      )
    }, 800)

    return () => window.clearTimeout(timer)
  }, [])

  return (
    <main className="min-h-screen bg-background p-10 text-foreground">
      <AddWidgetDialog
        activeWidgetIds={widgets}
        onAdd={(id) =>
          setWidgets((current) =>
            current.includes(id) ? current : [...current, id]
          )
        }
        onRemove={(id) =>
          setWidgets((current) => current.filter((widget) => widget !== id))
        }
        open={open}
        onOpenChange={setOpen}
      />
      <div className="fixed right-2 bottom-2 z-[100] rounded bg-red-600 px-2 py-1 text-xs text-white">
        {metrics}
      </div>
    </main>
  )
}
