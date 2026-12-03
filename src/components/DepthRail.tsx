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

    const update = () => {
      frame = 0
      const mid = window.scrollY + window.innerHeight * 0.45
      let next: Active = "cover"

      for (const stop of stops) {
        const section = document.getElementById(stop.id)
        if (!section) continue
        const top = section.getBoundingClientRect().top + window.scrollY
        if (top <= mid) next = stop.key
      }

      setActive(next)

      const color = next === "cover" || next === "kernel" ? "#1b1a17" : "#eeece7"
      if (theme && theme.content !== color) theme.content = color
    }

    const onScroll = () => {
      hasScrolled.current = true
      if (frame) return
      frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [])

  useEffect(() => {
    if (!hasScrolled.current) return
    if (active === "cover") {
      if (window.location.hash) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search)
      }
      return
    }
    const id = active === "surface" ? "about" : active
    if (window.location.hash === `#${id}`) return
    window.history.replaceState(null, "", `#${id}`)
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
