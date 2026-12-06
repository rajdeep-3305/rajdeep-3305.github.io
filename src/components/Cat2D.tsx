import { useEffect, useRef, useState } from "react"
import { starPath } from "./Glyphs"

const FIELD_GLYPHS = ["·", "+", "*", "×"]
const PURR_LINES = ["purr…", "mrrp", "prrr", "mew"]
const SPARK_GLYPHS = ["+", "*", "~", "·"]
const NAP_AFTER_MS = 18000

type Cell = {
  x: number
  y: number
  dx: number
  dy: number
  vx: number
  vy: number
  glyph: string
}

type Spark = {
  x: number
  y: number
  vx: number
  vy: number
  born: number
  life: number
  glyph: string
}

export function Cat2D() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const triggerPetRef = useRef<() => void>(() => {})
  const [caption, setCaption] = useState("tap to pet")
  const [purring, setPurring] = useState(false)

  const stateRef = useRef({
    lookX: 0,
    lookY: 0,
    targetLookX: 0,
    targetLookY: 0,
    hover: 0,
    targetHover: 0,
    purr: 0,
    purrUntil: 0,
    boopUntil: 0,
    surprisedUntil: 0,
    bounce: 0,
    bounceVel: 0,
    charmAngle: 0,
    charmVel: 0,
    earTwitchL: 0,
    earTwitchR: 0,
    nextBlink: 2600,
    blinkUntil: 0,
    nextTwitch: 3400,
    petCount: 0,
    scritchHeat: 0,
    lastScritchSpark: 0,
    lastPointerX: 0,
    lastPointerY: 0,
    lastActivityAt: 0,
    nextNapGlyph: 0,
    nap: 0,
    rippleBorn: -9999,
    pointer: { x: 0, y: 0, active: false },
    sparks: [] as Spark[],
    scatterPulse: false,
    noseX: 0,
    noseY: 0,
    noseRadius: 24,
    headTopY: 0,
    headBottomY: 0,
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const starShape = new Path2D(starPath)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)")
    let width = 0
    let height = 0
    let dpr = 1
    let cells: Cell[] = []
    let latticeCache: HTMLCanvasElement | null = null
    let gridMoving = false
    let raf = 0
    let running = false
    let visible = true
    let activeCaption = "tap to pet"
    let activePurrAttr = false
    let cancelled = false
    let lastTime = performance.now()
    stateRef.current.lastActivityAt = lastTime

    const rebuildLatticeCache = () => {
      if (!width || !height) return
      if (!latticeCache) latticeCache = document.createElement("canvas")
      latticeCache.width = Math.round(width * dpr)
      latticeCache.height = Math.round(height * dpr)
      const lctx = latticeCache.getContext("2d")
      if (!lctx) return
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      lctx.clearRect(0, 0, width, height)

      const size = Math.min(width, height)
      const k = size * 0.78
      const cx = width / 2
      const cy = height * 0.49
      const step = size / (cells.length ? Math.sqrt(cells.length) : 25)
      const clearRx = k * 0.31
      const clearRy = k * 0.34

      lctx.textAlign = "center"
      lctx.textBaseline = "middle"
      lctx.fillStyle = "#f2f0eb"
      lctx.font = `${step * 0.56}px "Geist Mono Variable", ui-monospace, monospace`
      for (const cell of cells) {
        const nx = (cell.x - cx) / clearRx
        const ny = (cell.y - (cy + k * 0.01)) / clearRy
        const dCenter = Math.hypot(nx, ny)
        if (dCenter < 0.88) continue
        const edgeFade = dCenter < 1.2 ? (dCenter - 0.88) / 0.32 : 1
        lctx.globalAlpha = Math.max(0.02, 0.12 * edgeFade)
        lctx.fillText(cell.glyph, cell.x, cell.y)
      }
      lctx.globalAlpha = 1
    }

    const syncCaption = (nextText: string, nextPurr: boolean) => {
      if (activeCaption !== nextText) {
        activeCaption = nextText
        setCaption(nextText)
      }
      if (activePurrAttr !== nextPurr) {
        activePurrAttr = nextPurr
        setPurring(nextPurr)
      }
    }

    const buildGrid = () => {
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      width = rect.width
      height = rect.height
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const size = Math.min(width, height)
      const cols = size < 200 ? 19 : size < 340 ? 25 : 31
      const step = size / cols
      const offsetX = (width - size) / 2
      const offsetY = (height - size) / 2

      cells = []
      for (let row = 0; row < cols; row++) {
        for (let col = 0; col < cols; col++) {
          cells.push({
            x: offsetX + (col + 0.5) * step,
            y: offsetY + (row + 0.5) * step,
            dx: 0,
            dy: 0,
            vx: 0,
            vy: 0,
            glyph: FIELD_GLYPHS[(row * 3 + col * 2) % FIELD_GLYPHS.length],
          })
        }
      }
      gridMoving = false
      rebuildLatticeCache()
    }

    const scatterGrid = (strength: number) => {
      const cx = width / 2
      const cy = height * 0.49
      for (const cell of cells) {
        const rx = cell.x - cx
        const ry = cell.y - cy
        const dist = Math.hypot(rx, ry) || 1
        const jitter = (Math.random() - 0.5) * 0.7
        const angle = Math.atan2(ry, rx) + jitter
        const speed = strength * (0.45 + Math.random() * 0.85) * Math.max(0.25, 1 - dist / (width * 0.7))
        cell.vx += Math.cos(angle) * speed
        cell.vy += Math.sin(angle) * speed
      }
      gridMoving = true
    }

    const spawnSparks = (now: number, glyphs: string[], yOffset = 0) => {
      const s = stateRef.current
      const cx = width / 2
      const cy = height * 0.49
      const k = Math.min(width, height) * 0.78
      for (let i = 0; i < glyphs.length; i++) {
        const side = i % 2 === 0 ? -1 : 1
        s.sparks.push({
          x: cx + side * k * (0.19 + Math.random() * 0.12),
          y: cy - k * (0.35 + yOffset + Math.random() * 0.05),
          vx: side * (10 + Math.random() * 14),
          vy: -(22 + Math.random() * 14),
          born: now + i * 75,
          life: 950 + Math.random() * 450,
          glyph: glyphs[i],
        })
      }
    }

    const drawHeadPath = (hx: number, hy: number, r: number) => {
      ctx.beginPath()
      ctx.moveTo(hx, hy - r * 0.77)
      ctx.bezierCurveTo(
        hx + r * 0.62,
        hy - r * 0.77,
        hx + r * 1.05,
        hy - r * 0.4,
        hx + r * 1.03,
        hy + r * 0.16,
      )
      ctx.bezierCurveTo(
        hx + r * 1.01,
        hy + r * 0.63,
        hx + r * 0.58,
        hy + r * 0.78,
        hx,
        hy + r * 0.78,
      )
      ctx.bezierCurveTo(
        hx - r * 0.58,
        hy + r * 0.78,
        hx - r * 1.01,
        hy + r * 0.63,
        hx - r * 1.03,
        hy + r * 0.16,
      )
      ctx.bezierCurveTo(
        hx - r * 1.05,
        hy - r * 0.4,
        hx - r * 0.62,
        hy - r * 0.77,
        hx,
        hy - r * 0.77,
      )
      ctx.closePath()
    }

    const drawEar = (
      side: -1 | 1,
      hx: number,
      hy: number,
      k: number,
      twitch: number,
      hoverBoost: number,
      napAmt: number,
      ink: string,
      paper: string,
    ) => {
      ctx.save()
      const pivotX = hx + side * k * 0.145
      const pivotY = hy - k * 0.14
      ctx.translate(pivotX, pivotY)
      ctx.rotate(side * (twitch * 0.24 - hoverBoost * 0.04 + napAmt * 0.07))

      ctx.fillStyle = paper
      ctx.beginPath()
      ctx.moveTo(-side * k * 0.088, -k * 0.008)
      ctx.quadraticCurveTo(side * k * 0.01, -k * 0.132, side * k * 0.064, -k * 0.148)
      ctx.quadraticCurveTo(side * k * 0.098, -k * 0.156, side * k * 0.096, -k * 0.112)
      ctx.quadraticCurveTo(side * k * 0.095, -k * 0.036, side * k * 0.072, k * 0.044)
      ctx.closePath()
      ctx.fill()

      ctx.fillStyle = ink
      ctx.beginPath()
      ctx.moveTo(-side * k * 0.042, -k * 0.022)
      ctx.quadraticCurveTo(side * k * 0.015, -k * 0.095, side * k * 0.05, -k * 0.106)
      ctx.quadraticCurveTo(side * k * 0.068, -k * 0.11, side * k * 0.067, -k * 0.084)
      ctx.quadraticCurveTo(side * k * 0.064, -k * 0.038, side * k * 0.044, k * 0.008)
      ctx.closePath()
      ctx.fill()

      ctx.restore()
    }

    const draw = (now: number) => {
      if (!width || !height) return
      const s = stateRef.current
      const paper = "#f2f0eb"
      const ink = "#1b1a17"
      const faintInk = "rgb(27 26 23 / 28%)"
      const mutedInk = "rgb(27 26 23 / 42%)"
      const faintPaper = "rgb(242 240 235 / 62%)"
      const size = Math.min(width, height)
      const k = size * 0.78
      const cx = width / 2
      const cy = height * 0.49
      const staticMode = reduce.matches

      ctx.clearRect(0, 0, width, height)

      const step = size / (cells.length ? Math.sqrt(cells.length) : 25)
      const hoverRadius = Math.max(40, size * 0.22)
      const ripElapsed = (now - s.rippleBorn) / 1000
      const ripRadius = ripElapsed * size * 0.72
      const ripActive = !staticMode && ripElapsed >= 0 && ripElapsed < 1.1

      if (!gridMoving && !s.pointer.active && !ripActive && latticeCache) {
        ctx.drawImage(latticeCache, 0, 0, width, height)
      } else {
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillStyle = paper
        ctx.font = `${step * 0.56}px "Geist Mono Variable", ui-monospace, monospace`

        const clearRx = k * 0.31
        const clearRy = k * 0.34
        const ripBandWidth = size * 0.09
        for (const cell of cells) {
          const x = cell.x + cell.dx
          const y = cell.y + cell.dy

          const nx = (x - cx) / clearRx
          const ny = (y - (cy + k * 0.01)) / clearRy
          const dCenter = Math.hypot(nx, ny)
          if (dCenter < 0.88) continue

          const edgeFade = dCenter < 1.2 ? (dCenter - 0.88) / 0.32 : 1
          let alpha = 0.12 * edgeFade

          if (ripActive) {
            const distFromCat = Math.hypot(x - cx, y - cy)
            const ringDelta = (distFromCat - ripRadius) / ripBandWidth
            const ringBand = Math.exp(-(ringDelta * ringDelta))
            alpha += ringBand * (1 - ripElapsed / 1.1) * 0.24 * edgeFade
          }

          if (s.pointer.active) {
            const dist = Math.hypot(x - s.pointer.x, y - s.pointer.y)
            if (dist < hoverRadius) {
              alpha += (1 - dist / hoverRadius) * 0.26 * edgeFade
            }
          }

          ctx.globalAlpha = Math.max(0.02, Math.min(0.46, alpha))
          ctx.fillText(cell.glyph, x, y)
        }
        ctx.globalAlpha = 1
      }

      const floorY = cy + k * 0.355
      ctx.strokeStyle = "rgb(242 240 235 / 22%)"
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(cx - k * 0.29, floorY)
      ctx.lineTo(cx + k * 0.29, floorY)
      ctx.stroke()

      const t = staticMode ? 0 : now / 1000
      const breathSpeed = s.nap > 0.5 ? 1.35 : 2.1
      const breath = staticMode ? 0 : Math.sin(t * breathSpeed) * k * 0.0055
      const sy = 1 - s.bounce * 0.085
      const sx = 1 / Math.sqrt(Math.max(0.7, sy))

      ctx.save()
      ctx.translate(cx, floorY)
      ctx.scale(sx, sy)
      ctx.translate(-cx, -floorY)

      const tailFreq = s.nap > 0.5 ? 0.65 : 1.7 + s.purr * 2.9
      const w1 = staticMode ? 0 : Math.sin(t * tailFreq)
      const w2 = staticMode ? 0 : Math.sin(t * tailFreq - 1.1)
      const curlTight = s.nap * 0.055
      const tailMidX = cx + k * (0.285 - curlTight * 0.6 + w1 * 0.016)
      const tailMidY = floorY - k * (0.135 + w1 * 0.018)
      const tailTipX = cx + k * (0.315 - curlTight + w2 * 0.028)
      const tailTipY = floorY - k * (0.205 - s.nap * 0.05 + w2 * 0.044 + s.purr * 0.036)
      const tailW = Math.max(8, k * 0.068)

      ctx.strokeStyle = ink
      ctx.lineCap = "round"
      ctx.lineWidth = tailW + Math.max(3, k * 0.024)
      ctx.beginPath()
      ctx.moveTo(cx + k * 0.115, floorY - tailW * 0.52)
      ctx.bezierCurveTo(cx + k * 0.255, floorY - tailW * 0.45, tailMidX, tailMidY, tailTipX, tailTipY)
      ctx.stroke()

      ctx.strokeStyle = paper
      ctx.lineWidth = tailW
      ctx.beginPath()
      ctx.moveTo(cx + k * 0.115, floorY - tailW * 0.52)
      ctx.bezierCurveTo(cx + k * 0.255, floorY - tailW * 0.45, tailMidX, tailMidY, tailTipX, tailTipY)
      ctx.stroke()

      ctx.fillStyle = paper
      ctx.beginPath()
      ctx.moveTo(cx - k * 0.15, cy + k * 0.02)
      ctx.bezierCurveTo(cx - k * 0.23, cy + k * 0.17, cx - k * 0.225, floorY - k * 0.04, cx - k * 0.165, floorY)
      ctx.lineTo(cx + k * 0.165, floorY)
      ctx.bezierCurveTo(cx + k * 0.225, floorY - k * 0.04, cx + k * 0.23, cy + k * 0.17, cx + k * 0.15, cy + k * 0.02)
      ctx.closePath()
      ctx.fill()

      ctx.strokeStyle = ink
      ctx.lineCap = "round"
      ctx.lineJoin = "round"
      for (const side of [-1, 1] as const) {
        const px = cx + side * k * 0.072
        const py = floorY - k * 0.002
        const pw = k * 0.04
        const ph = k * 0.026

        ctx.fillStyle = paper
        ctx.lineWidth = Math.max(1.4, k * 0.0095)
        ctx.beginPath()
        ctx.moveTo(px - pw, py)
        ctx.bezierCurveTo(px - pw, py - ph * 1.35, px + pw, py - ph * 1.35, px + pw, py)
        ctx.stroke()

        ctx.lineWidth = Math.max(1, k * 0.006)
        ctx.beginPath()
        ctx.moveTo(px - pw * 0.34, py)
        ctx.lineTo(px - pw * 0.34, py - ph * 0.32)
        ctx.moveTo(px + pw * 0.34, py)
        ctx.lineTo(px + pw * 0.34, py - ph * 0.32)
        ctx.stroke()
      }

      const hx = cx + s.lookX * k * 0.014
      const hy = cy - k * 0.092 + breath + s.lookY * k * 0.009 + s.nap * k * 0.014
      const headR = k * 0.235
      const tilt = s.lookX * 0.042 + Math.sin(t * 1.4) * (staticMode ? 0 : 0.012) - s.nap * 0.035

      s.headTopY = hy - headR * 0.9
      s.headBottomY = hy + headR * 0.2

      ctx.save()
      ctx.translate(hx, hy)
      ctx.rotate(tilt)
      ctx.translate(-hx, -hy)

      ctx.strokeStyle = faintPaper
      ctx.lineWidth = Math.max(1.2, k * 0.0062)
      for (const side of [-1, 1] as const) {
        ctx.beginPath()
        ctx.moveTo(hx + side * headR * 0.95, hy + headR * 0.14)
        ctx.quadraticCurveTo(hx + side * headR * 1.18, hy + headR * 0.08, hx + side * headR * 1.39, hy + headR * 0.11)
        ctx.moveTo(hx + side * headR * 0.96, hy + headR * 0.27)
        ctx.quadraticCurveTo(hx + side * headR * 1.18, hy + headR * 0.29, hx + side * headR * 1.36, hy + headR * 0.37)
        ctx.stroke()
      }

      drawEar(-1, hx, hy, k, s.earTwitchL, s.hover, s.nap, ink, paper)
      drawEar(1, hx, hy, k, s.earTwitchR, s.hover, s.nap, ink, paper)

      ctx.fillStyle = paper
      drawHeadPath(hx, hy, headR)
      ctx.fill()

      const collarY = hy + headR * 0.745
      ctx.strokeStyle = "rgb(27 26 23 / 62%)"
      ctx.lineWidth = Math.max(1.3, k * 0.008)
      ctx.beginPath()
      ctx.moveTo(hx - headR * 0.42, hy + headR * 0.69)
      ctx.quadraticCurveTo(hx, collarY + headR * 0.075, hx + headR * 0.42, hy + headR * 0.69)
      ctx.stroke()

      const starSize = headR * 0.175
      ctx.save()
      ctx.translate(hx, collarY + headR * 0.055)
      ctx.rotate(s.charmAngle)
      ctx.translate(-starSize * 0.5, starSize * 0.08)
      ctx.scale(starSize / 100, starSize / 100)
      ctx.fillStyle = ink
      ctx.fill(starShape)
      ctx.restore()

      ctx.strokeStyle = faintInk
      ctx.lineWidth = Math.max(1.2, k * 0.0068)
      for (const offset of [-0.14, 0, 0.14]) {
        const len = offset === 0 ? 0.16 : 0.115
        const x = hx + headR * offset
        ctx.beginPath()
        ctx.moveTo(x, hy - headR * 0.66)
        ctx.lineTo(x + headR * offset * 0.12, hy - headR * (0.66 - len))
        ctx.stroke()
      }

      const fx = hx + s.lookX * k * 0.022
      const fy = hy + s.lookY * k * 0.014
      const isBlinking = now < s.blinkUntil
      const isBoop = now < s.boopUntil
      const isSurprised = now < s.surprisedUntil
      const isPurring = s.purr > 0.25 && !isBoop && !isSurprised
      const isNapping = s.nap > 0.55 && !isPurring && !isBoop && !isSurprised

      const eyeSpacing = headR * 0.43
      const eyeY = fy + headR * 0.075
      ctx.strokeStyle = ink
      ctx.fillStyle = ink

      for (const side of [-1, 1] as const) {
        const ex = fx + side * eyeSpacing
        if (isPurring) {
          ctx.lineWidth = Math.max(2, k * 0.0145)
          ctx.beginPath()
          ctx.moveTo(ex - headR * 0.145, eyeY + headR * 0.055)
          ctx.quadraticCurveTo(ex, eyeY - headR * 0.135, ex + headR * 0.145, eyeY + headR * 0.055)
          ctx.stroke()
        } else if (isBlinking || isNapping) {
          ctx.lineWidth = Math.max(1.8, k * 0.0125)
          ctx.beginPath()
          ctx.moveTo(ex - headR * 0.135, eyeY + (isNapping ? headR * 0.02 : 0))
          ctx.quadraticCurveTo(ex, eyeY + headR * 0.075, ex + headR * 0.135, eyeY + (isNapping ? headR * 0.02 : 0))
          ctx.stroke()
        } else {
          const rx = headR * (isSurprised || isBoop ? 0.146 : 0.135)
          const ry = headR * (isSurprised || isBoop ? 0.165 : 0.158)
          ctx.beginPath()
          ctx.ellipse(ex, eyeY, rx, ry, 0, 0, Math.PI * 2)
          ctx.fill()

          ctx.fillStyle = paper
          const shineX = ex + s.lookX * headR * 0.068 - rx * 0.16
          const shineY = eyeY + s.lookY * headR * 0.064 - ry * 0.2
          ctx.beginPath()
          ctx.arc(shineX, shineY, rx * 0.38, 0, Math.PI * 2)
          ctx.fill()

          ctx.beginPath()
          ctx.arc(ex + s.lookX * headR * 0.03 + rx * 0.28, eyeY + s.lookY * headR * 0.03 + ry * 0.34, rx * 0.16, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = ink
        }
      }

      if (isPurring || isBoop) {
        ctx.strokeStyle = mutedInk
        ctx.lineWidth = Math.max(1.2, k * 0.008)
        for (const side of [-1, 1] as const) {
          const bx = fx + side * headR * 0.61
          const by = fy + headR * 0.255
          for (const d of [-1, 0, 1]) {
            const ox = bx + d * headR * 0.052
            ctx.beginPath()
            ctx.moveTo(ox - headR * 0.018, by + headR * 0.036)
            ctx.lineTo(ox + headR * 0.022, by - headR * 0.036)
            ctx.stroke()
          }
        }
      }

      // nose screen coords are stored for the boop hit test
      const noseY = fy + headR * 0.22
      s.noseX = fx
      s.noseY = noseY
      s.noseRadius = headR * 0.34

      ctx.fillStyle = ink
      ctx.beginPath()
      ctx.moveTo(fx - headR * 0.068, noseY - headR * 0.024)
      ctx.quadraticCurveTo(fx, noseY - headR * 0.038, fx + headR * 0.068, noseY - headR * 0.024)
      ctx.quadraticCurveTo(fx + headR * 0.03, noseY + headR * 0.048, fx, noseY + headR * 0.052)
      ctx.quadraticCurveTo(fx - headR * 0.03, noseY + headR * 0.048, fx - headR * 0.068, noseY - headR * 0.024)
      ctx.closePath()
      ctx.fill()

      ctx.strokeStyle = ink
      ctx.lineWidth = Math.max(1.5, k * 0.0115)
      if (isSurprised || isBoop) {
        ctx.beginPath()
        ctx.ellipse(fx, noseY + headR * 0.145, headR * 0.05, headR * 0.065, 0, 0, Math.PI * 2)
        ctx.stroke()
      } else {
        const mouthTop = noseY + headR * 0.042
        const scoopY = noseY + headR * 0.115
        ctx.beginPath()
        ctx.moveTo(fx, mouthTop)
        ctx.lineTo(fx, scoopY)
        ctx.quadraticCurveTo(fx - headR * 0.055, scoopY + headR * 0.08, fx - headR * 0.11, scoopY + headR * 0.012)
        ctx.moveTo(fx, scoopY)
        ctx.quadraticCurveTo(fx + headR * 0.055, scoopY + headR * 0.08, fx + headR * 0.11, scoopY + headR * 0.012)
        ctx.stroke()
      }

      ctx.restore()
      ctx.restore()

      if (s.sparks.length) {
        ctx.font = `600 ${Math.max(12, k * 0.056)}px "Geist Mono Variable", ui-monospace, monospace`
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillStyle = paper
        for (const sp of s.sparks) {
          const age = now - sp.born
          if (age < 0 || age > sp.life) continue
          const p = age / sp.life
          const alpha = Math.sin(Math.min(1, p) * Math.PI) * 0.85
          ctx.globalAlpha = alpha
          ctx.fillText(sp.glyph, sp.x, sp.y)
        }
        ctx.globalAlpha = 1
      }
    }

    const tick = (now: number) => {
      if (!visible || document.hidden || reduce.matches) {
        running = false
        draw(now)
        return
      }

      const dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      const s = stateRef.current

      const kFollow = 1 - Math.exp(-dt * 10)
      s.lookX += (s.targetLookX - s.lookX) * kFollow
      s.lookY += (s.targetLookY - s.lookY) * kFollow
      s.hover += (s.targetHover - s.hover) * (1 - Math.exp(-dt * 8))

      s.bounceVel += (-s.bounce * 180 - s.bounceVel * 14) * dt
      s.bounce += s.bounceVel * dt
      s.charmVel += (-s.charmAngle * 110 - s.charmVel * 7.5) * dt
      s.charmAngle += s.charmVel * dt

      const earDecay = Math.exp(-dt * 12)
      s.earTwitchL *= earDecay
      s.earTwitchR *= earDecay
      s.scritchHeat = Math.max(0, s.scritchHeat - dt * 1.15)

      if (s.scatterPulse) {
        s.scatterPulse = false
        scatterGrid(340)
        spawnSparks(now, ["+", "*", "~", "·"])
      }

      const purringNow = now < s.purrUntil
      const boopNow = now < s.boopUntil
      const idleMs = now - s.lastActivityAt
      const sleepyTarget = idleMs > NAP_AFTER_MS && !purringNow && !boopNow && s.hover < 0.2 ? 1 : 0

      s.purr += ((purringNow ? 1 : 0) - s.purr) * (1 - Math.exp(-dt * 7))
      s.nap += (sleepyTarget - s.nap) * (1 - Math.exp(-dt * 3))

      if (boopNow) {
        syncCaption("boop!", true)
      } else if (purringNow) {
        if (!activePurrAttr) syncCaption(PURR_LINES[(s.petCount - 1 + PURR_LINES.length) % PURR_LINES.length], true)
      } else if (s.nap > 0.65) {
        syncCaption("napping…", false)
        if (now > s.nextNapGlyph) {
          s.nextNapGlyph = now + 1350
          spawnSparks(now, ["z"], 0.02)
        }
      } else {
        syncCaption("tap to pet", false)
      }

      if (now > s.nextBlink) {
        s.blinkUntil = now + 145
        s.nextBlink = now + 2600 + Math.random() * 2800
      }
      if (now > s.nextTwitch && s.nap < 0.3) {
        if (Math.random() > 0.5) s.earTwitchL = 1
        else s.earTwitchR = 1
        s.nextTwitch = now + 2400 + Math.random() * 3400
      }

      if (gridMoving || s.pointer.active) {
        const size = Math.min(width, height)
        const radius = Math.max(40, size * 0.22)
        const radiusSq = radius * radius
        const damping = Math.exp(-9 * dt)
        let stillMoving = false
        for (const cell of cells) {
          if (s.pointer.active) {
            const dx = cell.x + cell.dx - s.pointer.x
            const dy = cell.y + cell.dy - s.pointer.y
            const dSq = dx * dx + dy * dy
            if (dSq < radiusSq && dSq > 0.01) {
              const d = Math.sqrt(dSq)
              const f = (1 - d / radius) * 1400
              cell.vx += (dx / d) * f * dt
              cell.vy += (dy / d) * f * dt
            }
          }
          cell.vx += -cell.dx * 70 * dt
          cell.vy += -cell.dy * 70 * dt
          cell.vx *= damping
          cell.vy *= damping
          cell.dx += cell.vx * dt
          cell.dy += cell.vy * dt
          if (
            !stillMoving &&
            (Math.abs(cell.dx) > 0.04 ||
              Math.abs(cell.dy) > 0.04 ||
              Math.abs(cell.vx) > 0.4 ||
              Math.abs(cell.vy) > 0.4)
          ) {
            stillMoving = true
          }
        }
        gridMoving = stillMoving
      }

      if (s.sparks.length) {
        for (const sp of s.sparks) {
          if (now >= sp.born) {
            sp.x += sp.vx * dt
            sp.y += sp.vy * dt
            sp.vy *= Math.exp(-1.5 * dt)
          }
        }
        s.sparks = s.sparks.filter((sp) => now - sp.born <= sp.life)
      }

      draw(now)
      raf = requestAnimationFrame(tick)
    }

    const start = () => {
      if (reduce.matches) {
        draw(performance.now())
        return
      }
      if (!running && visible && !document.hidden) {
        running = true
        lastTime = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }

    const triggerReaction = (isBoop: boolean, line?: string) => {
      const now = performance.now()
      const s = stateRef.current
      s.lastActivityAt = now
      s.petCount += 1
      s.rippleBorn = now
      if (isBoop) {
        s.boopUntil = now + 480
        s.purrUntil = now + 2600
        s.bounceVel = -3.4
        s.charmVel = (Math.random() > 0.5 ? 1 : -1) * 7.5
        s.earTwitchL = -1
        s.earTwitchR = -1
        syncCaption("boop!", true)
        spawnSparks(now, ["*", "·"])
      } else {
        s.purrUntil = now + 2400
        s.bounceVel = 2.9
        s.charmVel = (s.petCount % 2 === 0 ? 1 : -1) * 5.2
        s.earTwitchL = 1
        s.earTwitchR = -1
        syncCaption(line ?? PURR_LINES[(s.petCount - 1) % PURR_LINES.length], true)
        spawnSparks(now, [
          SPARK_GLYPHS[s.petCount % SPARK_GLYPHS.length],
          SPARK_GLYPHS[(s.petCount + 1) % SPARK_GLYPHS.length],
          SPARK_GLYPHS[(s.petCount + 2) % SPARK_GLYPHS.length],
        ])
      }
      scatterGrid(isBoop ? 260 : 210)
      if (reduce.matches) {
        s.purr = 1
        s.nap = 0
        draw(now)
      }
    }
    triggerPetRef.current = () => triggerReaction(false)

    const onPointerMove = (e: PointerEvent) => {
      if (!visible) return
      const now = performance.now()
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const s = stateRef.current
      const prevNap = s.nap
      s.lastActivityAt = now

      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2
      s.targetLookX = Math.max(-1, Math.min(1, nx))
      s.targetLookY = Math.max(-1, Math.min(1, ny))

      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      s.targetHover = inside ? 1 : 0

      if (inside && prevNap > 0.5) {
        s.earTwitchL = 1
        s.earTwitchR = -0.5
      }

      const px = e.clientX - rect.left
      const py = e.clientY - rect.top

      if (inside && e.pointerType !== "touch") {
        const overHead =
          Math.abs(px - width / 2) < Math.min(width, height) * 0.24 &&
          py >= s.headTopY &&
          py <= s.headBottomY
        if (overHead && s.lastPointerX !== 0) {
          const move = Math.hypot(px - s.lastPointerX, py - s.lastPointerY)
          s.scritchHeat += Math.min(0.45, move / 90)
          if (s.scritchHeat > 1.35) {
            s.purrUntil = now + 1800
            s.earTwitchL = Math.sin(now * 0.03) * 0.55
            s.earTwitchR = Math.cos(now * 0.03) * 0.55
            syncCaption("scritches…", true)
            if (now - s.lastScritchSpark > 460) {
              s.lastScritchSpark = now
              s.charmVel += (Math.random() - 0.5) * 3.5
              spawnSparks(now, [SPARK_GLYPHS[Math.floor(now) % SPARK_GLYPHS.length]])
            }
          }
        }
      }

      s.lastPointerX = px
      s.lastPointerY = py
      s.pointer.x = px
      s.pointer.y = py
      s.pointer.active = inside
    }

    const onPointerLeave = () => {
      const s = stateRef.current
      s.targetHover = 0
      s.pointer.active = false
      s.targetLookX = 0
      s.targetLookY = 0
      s.lastPointerX = 0
    }

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const px = e.clientX - rect.left
      const py = e.clientY - rect.top
      const s = stateRef.current
      s.pointer.x = px
      s.pointer.y = py
      s.pointer.active = e.pointerType !== "touch"
      const noseDist = Math.hypot(px - s.noseX, py - s.noseY)
      triggerReaction(noseDist <= s.noseRadius)
    }

    const onReboot = () => {
      const now = performance.now()
      const s = stateRef.current
      s.lastActivityAt = now
      s.surprisedUntil = now + 900
      s.bounceVel = 3.2
      s.charmVel = 8
      s.earTwitchL = 1
      s.earTwitchR = 1
      s.rippleBorn = now
      s.scatterPulse = true
      start()
    }

    const ro = new ResizeObserver(() => {
      buildGrid()
      draw(performance.now())
    })
    ro.observe(canvas)

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) start()
        else {
          running = false
          cancelAnimationFrame(raf)
        }
      },
      { threshold: 0 },
    )
    io.observe(canvas)

    const onVisibility = () => {
      if (document.hidden) {
        running = false
        cancelAnimationFrame(raf)
      } else if (visible) {
        stateRef.current.lastActivityAt = performance.now()
        start()
      }
    }

    canvas.addEventListener("pointerdown", onPointerDown)
    canvas.addEventListener("pointerleave", onPointerLeave)
    window.addEventListener("pointermove", onPointerMove, { passive: true })
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("stack:reboot", onReboot)
    reduce.addEventListener("change", start)

    buildGrid()
    draw(performance.now())
    start()
    document.fonts?.ready.then(() => {
      if (cancelled) return
      rebuildLatticeCache()
      draw(performance.now())
    })

    return () => {
      cancelled = true
      running = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      canvas.removeEventListener("pointerdown", onPointerDown)
      canvas.removeEventListener("pointerleave", onPointerLeave)
      window.removeEventListener("pointermove", onPointerMove)
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("stack:reboot", onReboot)
      reduce.removeEventListener("change", start)
    }
  }, [])

  return (
    <div className="cat2d-wrap">
      <canvas
        ref={canvasRef}
        className="cat2d-canvas"
        aria-label="Interactive 2D cat inside an ASCII field. Move cursor to make it watch or rub its head, tap its nose to boop, or tap to pet."
        role="img"
      />
      <button
        type="button"
        className="cat2d-caption"
        data-purr={purring}
        onClick={() => triggerPetRef.current()}
      >
        <span aria-live="polite">{caption}</span>
      </button>
    </div>
  )
}
