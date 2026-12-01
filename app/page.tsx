"use client"

import { AnimatePresence, motion } from "framer-motion"
import Image from "next/image"
import { useEffect, useLayoutEffect, useRef, useState } from "react"

import { PageTransition } from "@/components/page-transition"
import { StartPage } from "@/components/start-page"
import { Avatar } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { services, type Service } from "@/lib/services"

const SERVICE_INTERVAL_MS = 1800
const DEV_MODE = false
const DEFAULT_WIDTH = 120
const DEFAULT_SIZE = 0.85
const DEFAULT_GAP = 0.25

const widthTransition = {
  type: "spring" as const,
  stiffness: 120,
  damping: 20,
  mass: 0.8,
}

const headingGradient =
  "bg-gradient-to-r from-foreground/70 via-foreground to-foreground bg-clip-text select-none text-transparent dark:from-muted-foreground"

function ServiceLabel({ service }: { service: Service }) {
  const {
    logo,
    name,
    size = DEFAULT_SIZE,
    x = 0,
    y = 0,
    gap = DEFAULT_GAP,
  } = service

  return (
    <span
      className="inline-flex items-center"
      style={{ gap: `${gap}em`, transform: `translate(${x}em, ${y}em)` }}
    >
      <span
        className="relative block flex-none"
        style={{
          width: `${size}em`,
          height: `${size}em`,
        }}
      >
        <Image
          src={logo}
          alt=""
          fill
          sizes="64px"
          draggable={false}
          className="block object-contain object-center"
        />
      </span>
      <span className="py-[0.2em] leading-none font-medium">{name}</span>
    </span>
  )
}

function ServiceSwitcher() {
  const [index, setIndex] = useState(0)
  const [widths, setWidths] = useState<number[]>([])
  const measureRef = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const element = measureRef.current
    if (!element) return

    const measure = () =>
      setWidths(
        Array.from(element.children).map((child) =>
          Math.ceil((child as HTMLElement).getBoundingClientRect().width)
        )
      )

    measure()
    document.fonts.ready.then(measure)

    const observer = new ResizeObserver(measure)
    Array.from(element.children).forEach((child) => observer.observe(child))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (DEV_MODE) {
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "ArrowRight") {
          setIndex((current) => (current + 1) % services.length)
        } else if (event.key === "ArrowLeft") {
          setIndex(
            (current) => (current - 1 + services.length) % services.length
          )
        }
      }
      window.addEventListener("keydown", onKeyDown)
      return () => window.removeEventListener("keydown", onKeyDown)
    }

    const timer = setInterval(
      () => setIndex((current) => (current + 1) % services.length),
      SERVICE_INTERVAL_MS
    )
    return () => clearInterval(timer)
  }, [])

  const service = services[index]
  const width = widths[index] ?? DEFAULT_WIDTH

  return (
    <>
      <span
        ref={measureRef}
        className="pointer-events-none invisible absolute inline-flex w-max flex-col"
        aria-hidden="true"
      >
        {services.map((item) => (
          <span
            key={item.name}
            className="inline-flex w-max items-center px-2 whitespace-nowrap"
          >
            <ServiceLabel service={item} />
          </span>
        ))}
      </span>

      <motion.span
        initial={false}
        animate={{ width }}
        transition={widthTransition}
        className="relative inline-flex h-[1.75em] flex-none items-center justify-center overflow-hidden"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={service.name}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 inline-flex w-max items-center px-2 whitespace-nowrap"
          >
            <ServiceLabel service={service} />
            <motion.span
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.5, duration: 0.45, ease: "easeOut" }}
              className="absolute inset-x-0 top-1/2 h-0.5 origin-left -rotate-2 rounded-full bg-destructive shadow-[0_0_10px] shadow-destructive/60"
            />
          </motion.span>
        </AnimatePresence>
      </motion.span>
    </>
  )
}

export default function Page() {
  const [hasStarted, setHasStarted] = useState(false)

  return (
    <PageTransition view={hasStarted ? "home" : "landing"}>
      {hasStarted ? (
        <StartPage />
      ) : (
        <main className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-24 font-sans text-foreground">
          <div className="flex max-w-6xl flex-col items-center gap-6 text-center">
            <div className="flex flex-col items-center gap-3">
              <p className="flex items-center justify-center gap-3 text-3xl select-none">
                <span className="text-3xl font-medium">Goodbye,</span>
                <ServiceSwitcher />
              </p>

              <h1
                className={`${headingGradient} max-w-4xl pb-[0.12em] text-4xl leading-[1.1] font-semibold tracking-tight text-balance xl:text-5xl`}
              >
                Welcome{" "}
                <Avatar
                  size="hero"
                  className="inline-flex bg-zinc-900 align-middle"
                >
                  <Avatar.Image
                    src="/syn.png"
                    alt=""
                    fit="contain"
                    draggable={false}
                    className="scale-[1.8]"
                  />
                </Avatar>{" "}
                syn, <br /> Your new homepage is here
              </h1>
            </div>

            <p className="max-w-xl text-base font-normal text-foreground/85">
              Syn replaces your default start page with one that is built around
              you.
            </p>

            <div className="flex items-center gap-3">
              <Button size="lg" onClick={() => setHasStarted(true)}>
                Start for free
              </Button>
              <Button size="lg" variant="outline">
                Learn more
              </Button>
            </div>
          </div>
        </main>
      )}
    </PageTransition>
  )
}
