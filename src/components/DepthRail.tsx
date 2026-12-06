import { useEffect, useRef, useState } from "react"
import { layers, type LayerId } from "../content"
import { Star } from "./Glyphs"

type Active = "cover" | "surface" | LayerId | "contact"

const stops: Array<{ id: string; key: Active }> = [
  { id: "about", key: "surface" },
  { id: "interface", key: "interface" },
  { id: "platform", key: "platform" },
  { id: "kernel", key: "kernel" },
  { id: "hobbies", key: "hobbies" },
  { id: "contact", key: "contact" },
]

export function DepthRail() {
  const [active, setActive] = useState<Active>("cover")
  const hasScrolled = useRef(false)

  useEffect(() => {
    let frame = 0
    const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    let positions: Array<{ top: number; key: Active }> = []

    const measure = () => {
      positions = stops
        .map((stop) => {
          const el = document.getElementById(stop.id)
          if (!el) return null
          return { top: el.getBoundingClientRect().top + window.scrollY, key: stop.key }
        })
        .filter((entry): entry is { top: number; key: Active } => entry !== null)
    }

    const update = () => {
      frame = 0
      if (!positions.length) measure()
      const mid = window.scrollY + window.innerHeight * 0.45
      let next: Active = "cover"

      for (const entry of positions) {
        if (entry.top <= mid) next = entry.key
      }

      setActive((prev) => (prev === next ? prev : next))

      const color = next === "cover" || next === "kernel" ? "#1b1a17" : "#eeece7"
      if (theme && theme.content !== color) theme.content = color
    }

    const onScroll = () => {
      hasScrolled.current = true
      if (frame) return
      frame = requestAnimationFrame(update)
    }

    const onLayout = () => {
      measure()
      onScroll()
    }

    measure()
    update()

    const ro = new ResizeObserver(() => {
      measure()
      if (!frame) frame = requestAnimationFrame(update)
    })
    ro.observe(document.body)

    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onLayout, { passive: true })

    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onLayout)
    }
  }, [])

  useEffect(() => {
    if (!hasScrolled.current) return
    const timer = window.setTimeout(() => {
      if (active === "cover") {
        if (window.location.hash) {
          window.history.replaceState(null, "", window.location.pathname + window.location.search)
        }
        return
      }
      const id = active === "surface" ? "about" : active
      if (window.location.hash === `#${id}`) return
      window.history.replaceState(null, "", `#${id}`)
    }, 120)
    return () => window.clearTimeout(timer)
  }, [active])

  const tone = active === "cover" || active === "kernel" ? "ink" : "paper"

  const reboot = () => {
    window.dispatchEvent(new CustomEvent("stack:reboot"))
  }

  return (
    <nav className="depth" data-tone={tone} aria-label="Page sections">
      <Star className="depth-star" />

      <div className="depth-track">
        <span className="depth-line" aria-hidden="true" />
        <div className="depth-layers">
          {layers.map((layer) => (
            <a
              key={layer.id}
              href={`#${layer.id}`}
              className="depth-link"
              aria-current={active === layer.id ? "location" : undefined}
            >
              {layer.label}
            </a>
          ))}
        </div>
      </div>

      <a
        href="#top"
        className="depth-reboot"
        aria-current={active === "contact" ? "location" : undefined}
        onClick={reboot}
      >
        <span>reboot</span>
        <span aria-hidden="true">↑</span>
        <span className="sr-only">Back to the top</span>
      </a>
    </nav>
  )
}
