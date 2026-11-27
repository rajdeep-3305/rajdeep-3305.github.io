import { useEffect, useId, useRef, useState } from "react"

type Mode = "classic" | "blocks" | "words"

const ALPHABETS: Record<Exclude<Mode, "words">, string> = {
  classic: " .:-=+*#%@",
  blocks: " ░▒▓█",
}

const COLS = 36
const ROWS = 44

export function VeyloglyphPreview() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wordId = useId()
  const [mode, setMode] = useState<Mode>("classic")
  const [word, setWord] = useState("RAJDEEP")
  const [inverted, setInverted] = useState(false)

  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0.5, y: 0.5, active: false })
  const rippleRef = useRef<{ x: number; y: number; start: number } | null>(null)
  const modeRef = useRef<Mode>(mode)
  const wordRef = useRef(word)
  const invertedRef = useRef(inverted)
  const phaseRef = useRef(0)
  const drawNowRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    modeRef.current = mode
    wordRef.current = word
    invertedRef.current = inverted
    drawNowRef.current?.()
  }, [inverted, mode, word])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)")
    let raf = 0
    let visible = false

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(rect.width * dpr)
      canvas.height = Math.round(rect.height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const drawFrame = (now: number) => {
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      const w = rect.width
      const h = rect.height
      const cw = w / COLS
      const ch = h / ROWS
      const currentMode = modeRef.current
      const phrase = (wordRef.current.trim() || "RAJDEEP") + " "
      const inv = invertedRef.current

      ctx.fillStyle = inv ? "#f6f4ef" : "#1b1a17"
      ctx.fillRect(0, 0, w, h)

      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.font = `${Math.max(8, Math.min(cw, ch) * 1.02)}px "Geist Mono Variable", ui-monospace, monospace`
      ctx.fillStyle = inv ? "#1b1a17" : "#f2f0eb"

      const rip = rippleRef.current
      const ripAge = rip ? (now - rip.start) / 1000 : 99
      if (rip && ripAge > 1.8) rippleRef.current = null

      const phase = phaseRef.current

      for (let r = 0; r < ROWS; r++) {
        const ny = (r + 0.5) / ROWS
        for (let c = 0; c < COLS; c++) {
          const nx = (c + 0.5) / COLS

          const dx = nx - 0.5
          const dy = (ny - 0.48) * 1.18
          const dist = Math.sqrt(dx * dx + dy * dy)
          const angle = Math.atan2(dy, dx)
          const orbit = dist + 0.045 * Math.sin(angle * 3 + phase * 1.2)
          const bands =
            Math.exp(-Math.pow((orbit - 0.27) * 9.5, 2)) * 0.72 +
            Math.exp(-Math.pow(orbit * 5.2, 2)) * 0.92 +
            Math.sin(nx * 10 - phase * 0.8) * Math.cos(ny * 9 + phase * 0.6) * 0.16

          let lum = bands + 0.08
          let offsetX = 0
          let offsetY = 0

          if (pointerRef.current.active) {
            const pdx = nx - pointerRef.current.x
            const pdy = ny - pointerRef.current.y
            const pd = Math.sqrt(pdx * pdx + pdy * pdy)
            if (pd < 0.24 && pd > 0.001) {
              const push = (1 - pd / 0.24) * 10
              offsetX += (pdx / pd) * push
              offsetY += (pdy / pd) * push
              lum += (1 - pd / 0.24) * 0.28
            }
          }

          if (rip && ripAge < 1.8) {
            const rdx = nx - rip.x
            const rdy = ny - rip.y
            const rd = Math.sqrt(rdx * rdx + rdy * rdy)
            const front = ripAge * 0.75
            const band = Math.exp(-Math.pow((rd - front) * 14, 2)) * (1 - ripAge / 1.8)
            lum += band * 0.45
            if (rd > 0.001) {
              offsetX += (rdx / rd) * band * 8
              offsetY += (rdy / rd) * band * 8
            }
          }

          lum = Math.max(0, Math.min(1, lum))
          let chGlyph: string
          if (currentMode === "words") {
            const idx = (r * COLS + c) % phrase.length
            chGlyph = lum > 0.18 ? phrase[idx] : "·"
          } else {
            const alphabet = ALPHABETS[currentMode]
            const idx = Math.min(alphabet.length - 1, Math.floor(lum * (alphabet.length - 0.01)))
            chGlyph = alphabet[idx]
          }

          if (chGlyph === " ") continue
          ctx.globalAlpha = currentMode === "words" ? Math.max(0.14, lum) : Math.max(0.12, lum * 0.96)
          ctx.fillText(chGlyph, (c + 0.5) * cw + offsetX, (r + 0.5) * ch + offsetY)
        }
      }

      ctx.globalAlpha = 1
    }

    const tick = (now: number) => {
      if (!visible || document.hidden || reduce.matches) return
      phaseRef.current += 0.016
      drawFrame(now)
      raf = requestAnimationFrame(tick)
    }

    const start = () => {
      cancelAnimationFrame(raf)
      if (reduce.matches || !visible || document.hidden) {
        drawFrame(performance.now())
        return
      }
      raf = requestAnimationFrame(tick)
    }

    const stop = () => cancelAnimationFrame(raf)

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      pointerRef.current = {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
        active: true,
      }
      if (reduce.matches) drawFrame(performance.now())
    }

    const onPointerLeave = () => {
      pointerRef.current.active = false
      if (reduce.matches) drawFrame(performance.now())
    }

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      rippleRef.current = {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
        start: performance.now(),
      }
      if (reduce.matches) drawFrame(performance.now())
    }

    const ro = new ResizeObserver(() => {
      resize()
      drawFrame(performance.now())
    })
    ro.observe(canvas)

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) start()
        else stop()
      },
      { threshold: 0 },
    )
    io.observe(canvas)

    const onVisibility = () => {
      if (document.hidden) stop()
      else if (visible) start()
    }

    canvas.addEventListener("pointermove", onPointerMove)
    canvas.addEventListener("pointerleave", onPointerLeave)
    canvas.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("visibilitychange", onVisibility)
    reduce.addEventListener("change", start)

    resize()
    drawFrame(performance.now())
    drawNowRef.current = () => drawFrame(performance.now())

    return () => {
      drawNowRef.current = null
      stop()
      ro.disconnect()
      io.disconnect()
      canvas.removeEventListener("pointermove", onPointerMove)
      canvas.removeEventListener("pointerleave", onPointerLeave)
      canvas.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("visibilitychange", onVisibility)
      reduce.removeEventListener("change", start)
    }
  }, [])

  const triggerRipple = () => {
    rippleRef.current = { x: 0.5, y: 0.48, start: performance.now() }
    drawNowRef.current?.()
  }

  return (
    <figure className="feature-figure veylo-figure">
      <div className="veylo-stage">
        <canvas
          ref={canvasRef}
          className="veylo-canvas"
          aria-label="Interactive ASCII glyph field preview. Click or move pointer to distort."
        />
      </div>
      <figcaption className="veylo-bar">
        <div className="veylo-modes" role="group" aria-label="Glyph alphabet">
          {(["classic", "blocks", "words"] as const).map((key) => (
            <button
              key={key}
              type="button"
              className="veylo-chip"
              aria-pressed={mode === key}
              onClick={() => setMode(key)}
            >
              {key}
            </button>
          ))}
        </div>
        <div className="veylo-actions">
          <button
            type="button"
            className="veylo-chip"
            aria-pressed={inverted}
            onClick={() => setInverted((value) => !value)}
          >
            invert
          </button>
          <button type="button" className="veylo-ripple" onClick={triggerRipple}>
            ripple
          </button>
        </div>
        {mode === "words" ? (
          <div className="veylo-word-row">
            <label htmlFor={wordId} className="mono-note">
              phrase
            </label>
            <input
              id={wordId}
              type="text"
              className="veylo-word-input"
              value={word}
              maxLength={24}
              spellCheck={false}
              autoComplete="off"
              onChange={(event) => setWord(event.target.value)}
            />
          </div>
        ) : null}
      </figcaption>
    </figure>
  )
}
