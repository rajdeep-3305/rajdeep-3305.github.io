import { useEffect, useId, useRef, useState } from "react"

type Mode = "classic" | "blocks" | "words"

const ALPHABETS: Record<Exclude<Mode, "words">, string> = {
  classic: " .:-=+*#%@",
  blocks: " ░▒▓█",
}

const COLS = 36
const ROWS = 44
const TOTAL = COLS * ROWS

const GRID_NX = new Float32Array(COLS)
const GRID_NY = new Float32Array(ROWS)
const CELL_DIST = new Float32Array(TOTAL)
const CELL_ANG3 = new Float32Array(TOTAL)
for (let c = 0; c < COLS; c++) GRID_NX[c] = (c + 0.5) / COLS
for (let r = 0; r < ROWS; r++) {
  const ny = (r + 0.5) / ROWS
  GRID_NY[r] = ny
  const dy = (ny - 0.48) * 1.18
  for (let c = 0; c < COLS; c++) {
    const dx = GRID_NX[c] - 0.5
    const idx = r * COLS + c
    CELL_DIST[idx] = Math.sqrt(dx * dx + dy * dy)
    CELL_ANG3[idx] = Math.atan2(dy, dx) * 3
  }
}
const COL_WAVE = new Float32Array(COLS)
const ROW_WAVE = new Float32Array(ROWS)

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
      const phase12 = phase * 1.2
      const phase08 = phase * 0.8
      const phase06 = phase * 0.6
      const pActive = pointerRef.current.active
      const ptrX = pointerRef.current.x
      const ptrY = pointerRef.current.y
      const ripActive = Boolean(rip && ripAge < 1.8)
      const ripFront = ripAge * 0.75
      const ripFade = 1 - ripAge / 1.8
      const pLen = phrase.length
      const isWords = currentMode === "words"
      const alphabet = isWords ? "" : ALPHABETS[currentMode]
      const alphaScale = isWords ? 0 : alphabet.length - 0.01

      for (let c = 0; c < COLS; c++) COL_WAVE[c] = Math.sin(GRID_NX[c] * 10 - phase08) * 0.16
      for (let r = 0; r < ROWS; r++) ROW_WAVE[r] = Math.cos(GRID_NY[r] * 9 + phase06)

      for (let r = 0; r < ROWS; r++) {
        const ny = GRID_NY[r]
        const rowWave = ROW_WAVE[r]
        const baseY = (r + 0.5) * ch
        for (let c = 0; c < COLS; c++) {
          const cellIdx = r * COLS + c
          const nx = GRID_NX[c]

          const orbit = CELL_DIST[cellIdx] + 0.045 * Math.sin(CELL_ANG3[cellIdx] + phase12)
          const b1 = (orbit - 0.27) * 9.5
          const b2 = orbit * 5.2
          const bands =
            Math.exp(-(b1 * b1)) * 0.72 +
            Math.exp(-(b2 * b2)) * 0.92 +
            COL_WAVE[c] * rowWave

          let lum = bands + 0.08
          let offsetX = 0
          let offsetY = 0

          if (pActive) {
            const pdx = nx - ptrX
            const pdy = ny - ptrY
            const pdSq = pdx * pdx + pdy * pdy
            if (pdSq < 0.0576 && pdSq > 0.000001) {
              const pd = Math.sqrt(pdSq)
              const t = 1 - pd / 0.24
              const push = (t * 10) / pd
              offsetX += pdx * push
              offsetY += pdy * push
              lum += t * 0.28
            }
          }

          if (ripActive && rip) {
            const rdx = nx - rip.x
            const rdy = ny - rip.y
            const rd = Math.sqrt(rdx * rdx + rdy * rdy)
            const delta = (rd - ripFront) * 14
            const band = Math.exp(-(delta * delta)) * ripFade
            lum += band * 0.45
            if (rd > 0.001) {
              const push = (band * 8) / rd
              offsetX += rdx * push
              offsetY += rdy * push
            }
          }

          if (lum < 0) lum = 0
          else if (lum > 1) lum = 1

          let chGlyph: string
          if (isWords) {
            chGlyph = lum > 0.18 ? phrase[cellIdx % pLen] : "·"
            ctx.globalAlpha = lum > 0.14 ? lum : 0.14
          } else {
            chGlyph = alphabet[Math.min(alphabet.length - 1, Math.floor(lum * alphaScale))]
            if (chGlyph === " ") continue
            const a = lum * 0.96
            ctx.globalAlpha = a > 0.12 ? a : 0.12
          }
          ctx.fillText(chGlyph, (c + 0.5) * cw + offsetX, baseY + offsetY)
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
