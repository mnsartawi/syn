"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"

function PageTransition({
  view,
  children,
}: {
  view: string
  children: React.ReactNode
}) {
  const reduceMotion = useReducedMotion()

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={view}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={reduceMotion ? { duration: 0 } : { duration: 0.7 }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}

export { PageTransition }
