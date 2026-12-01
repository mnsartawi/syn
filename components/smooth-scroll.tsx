"use client"

import Lenis from "lenis"
import { useEffect, type ReactNode } from "react"

function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    const lenis = new Lenis({
      anchors: true,
      autoRaf: true,
      smoothWheel: true,
      prevent: (node) => node.hasAttribute("data-lenis-prevent"),
      respectReducedMotion: true,
    })

    return () => lenis.destroy()
  }, [])

  return children
}

export { SmoothScroll }
