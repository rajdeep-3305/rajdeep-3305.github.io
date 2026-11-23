import { useEffect, useRef, useState } from "react"

const FIELD_GLYPHS = ["·", "+", "*", "×"]
const PURR_LINES = ["purr…", "mrrp", "prrr", "mew"]
const SPARK_GLYPHS = ["+", "*", "~", "·"]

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
    surprisedUntil: 0,
    bounce: 0,
    bounceVel: 0,
    earTwitchL: 0,
    earTwitchR: 0,
    nextBlink: 2400,
    blinkUntil: 0,
    nextTwitch: 3200,
    petCount: 0,
    pointer: { x: 0, y: 0, active: false },
    sparks: [] as Spark[],
    scatterPulse: false,
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)")
    let width = 0
    let height = 0
    let dpr = 1
    let cells: Cell[] = []
    let raf = 0
    let running = false
    let visible = true
    let wasPurring = false
    let lastTime = performance.now()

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
    }

    const spawnSparks = (now: number, count: number) => {
      const s = stateRef.current
      const cx = width / 2
      const cy = height * 0.49
      const k = Math.min(width, height) * 0.78
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0 ? -1 : 1
        s.sparks.push({
          x: cx + side * k * (0.21 + Math.random() * 0.11),
          y: cy - k * (0.37 + Math.random() * 0.05),
          vx: side * (12 + Math.random() * 14),
          vy: -(24 + Math.random() * 16),
          born: now + i * 65,
          life: 950 + Math.random() * 450,
          glyph: SPARK_GLYPHS[(s.petCount + i) % SPARK_GLYPHS.length],
        })
      }
    }

    const draw = (now: number) => {
      if (!width || !height) return
      const s = stateRef.current
      const paper = "#f2f0eb"
      const ink = "#1b1a17"
      const mutedInk = "rgb(27 26 23 / 36%)"
      const faintPaper = "rgb(242 240 235 / 62%)"
      const size = Math.min(width, height)
      const k = size * 0.78
      const cx = width / 2
      const cy = height * 0.49
      const staticMode = reduce.matches

      ctx.clearRect(0, 0, width, height)

      const step = size / (cells.length ? Math.sqrt(cells.length) : 25)
      const hoverRadius = Math.max(40, size * 0.22)
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillStyle = paper
      ctx.font = `${step * 0.56}px "Geist Mono Variable", ui-monospace, monospace`

      const clearRx = k * 0.31
      const clearRy = k * 0.34
      for (const cell of cells) {
        const x = cell.x + cell.dx
        const y = cell.y + cell.dy
        const dCenter = Math.hypot((x - cx) / clearRx, (y - (cy + k * 0.01)) / clearRy)
        if (dCenter < 0.88) continue
        const edgeFade = dCenter < 1.2 ? (dCenter - 0.88) / 0.32 : 1
        let alpha = 0.12 * edgeFade
        if (s.pointer.active) {
          const dist = Math.hypot(x - s.pointer.x, y - s.pointer.y)
          if (dist < hoverRadius) alpha += (1 - dist / hoverRadius) * 0.26 * edgeFade
        }
        ctx.globalAlpha = Math.max(0.02, Math.min(0.42, alpha))
        ctx.fillText(cell.glyph, x, y)
      }
      ctx.globalAlpha = 1

      const floorY = cy + k * 0.355
      ctx.strokeStyle = "rgb(242 240 235 / 22%)"
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(cx - k * 0.28, floorY)
      ctx.lineTo(cx + k * 0.28, floorY)
      ctx.stroke()

      const t = staticMode ? 0 : now / 1000
      const breath = staticMode ? 0 : Math.sin(t * 2.1) * k * 0.005
      const sy = 1 - s.bounce * 0.085
      const sx = 1 / Math.sqrt(Math.max(0.7, sy))

      ctx.save()
      ctx.translate(cx, floorY)
      ctx.scale(sx, sy)
      ctx.translate(-cx, -floorY)

      const tailWave = staticMode ? 0 : Math.sin(t * (1.7 + s.purr * 2.8))
      const tailTipX = cx + k * (0.315 + tailWave * 0.022)
      const tailTipY = floorY - k * (0.195 + tailWave * 0.042 + s.purr * 0.035)
      const tailW = Math.max(8, k * 0.068)
      ctx.strokeStyle = paper
      ctx.lineCap = "round"
      ctx.lineWidth = tailW
      ctx.beginPath()
      ctx.moveTo(cx + k * 0.115, floorY - tailW * 0.52)
      ctx.bezierCurveTo(cx + k * 0.26, floorY - tailW * 0.45, cx + k * 0.285, floorY - k * 0.14, tailTipX, tailTipY)
      ctx.stroke()

      ctx.fillStyle = paper
      ctx.beginPath()
      ctx.moveTo(cx - k * 0.15, cy + k * 0.02)
      ctx.bezierCurveTo(cx - k * 0.23, cy + k * 0.17, cx - k * 0.225, floorY - k * 0.04, cx - k * 0.165, floorY)
      ctx.lineTo(cx + k * 0.165, floorY)
      ctx.bezierCurveTo(cx + k * 0.225, floorY - k * 0.04, cx + k * 0.23, cy + k * 0.17, cx + k * 0.15, cy + k * 0.02)
      ctx.closePath()
      ctx.fill()

      const hx = cx + s.lookX * k * 0.014
      const hy = cy - k * 0.092 + breath + s.lookY * k * 0.009
      const headR = k * 0.235
      ctx.save()
      ctx.translate(hx, hy)
      ctx.rotate(s.lookX * 0.04)
      ctx.translate(-hx, -hy)

      ctx.strokeStyle = faintPaper
      ctx.lineWidth = Math.max(1.2, k * 0.0065)
      for (const side of [-1, 1] as const) {
        ctx.beginPath()
        ctx.moveTo(hx + side * headR * 0.94, hy + headR * 0.14)
        ctx.lineTo(hx + side * headR * 1.38, hy + headR * 0.05)
        ctx.moveTo(hx + side * headR * 0.96, hy + headR * 0.28)
        ctx.lineTo(hx + side * headR * 1.35, hy + headR * 0.34)
        ctx.stroke()
      }

      for (const side of [-1, 1] as const) {
        ctx.save()
        ctx.translate(hx + side * k * 0.145, hy - k * 0.14)
        ctx.rotate(side * ((side < 0 ? s.earTwitchL : s.earTwitchR) * 0.24 - s.hover * 0.04))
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

      ctx.fillStyle = paper
      ctx.beginPath()
      ctx.ellipse(hx, hy, headR, headR * 0.78, 0, 0, Math.PI * 2)
      ctx.fill()

      const fx = hx + s.lookX * k * 0.022
      const fy = hy + s.lookY * k * 0.014
      const isBlinking = now < s.blinkUntil
      const isPurring = s.purr > 0.25
      const eyeY = fy + headR * 0.07
      ctx.strokeStyle = ink
      ctx.fillStyle = ink
      for (const side of [-1, 1] as const) {
        const ex = fx + side * headR * 0.43
        if (isPurring) {
          ctx.lineWidth = Math.max(2, k * 0.0145)
          ctx.beginPath()
          ctx.moveTo(ex - headR * 0.145, eyeY + headR * 0.055)
          ctx.quadraticCurveTo(ex, eyeY - headR * 0.135, ex + headR * 0.145, eyeY + headR * 0.055)
          ctx.stroke()
        } else if (isBlinking) {
          ctx.lineWidth = Math.max(1.8, k * 0.013)
          ctx.beginPath()
          ctx.moveTo(ex - headR * 0.135, eyeY)
          ctx.quadraticCurveTo(ex, eyeY + headR * 0.07, ex + headR * 0.135, eyeY)
          ctx.stroke()
        } else {
          const rx = headR * 0.135
          const ry = headR * 0.158
          ctx.beginPath()
          ctx.ellipse(ex, eyeY, rx, ry, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = paper
          ctx.beginPath()
          ctx.arc(ex + s.lookX * headR * 0.068 - rx * 0.16, eyeY + s.lookY * headR * 0.064 - ry * 0.2, rx * 0.38, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = ink
        }
      }

      if (isPurring) {
        ctx.strokeStyle = mutedInk
        ctx.lineWidth = Math.max(1.2, k * 0.008)
        for (const side of [-1, 1] as const) {
          const bx = fx + side * headR * 0.61
          const by = fy + headR * 0.25
          for (const d of [-1, 0, 1]) {
            const ox = bx + d * headR * 0.052
            ctx.beginPath()
            ctx.moveTo(ox - headR * 0.018, by + headR * 0.036)
            ctx.lineTo(ox + headR * 0.022, by - headR * 0.036)
            ctx.stroke()
          }
        }
      }

      const noseY = fy + headR * 0.22
      ctx.fillStyle = ink
      ctx.beginPath()
      ctx.moveTo(fx - headR * 0.068, noseY - headR * 0.024)
      ctx.quadraticCurveTo(fx, noseY - headR * 0.038, fx + headR * 0.068, noseY - headR * 0.024)
      ctx.quadraticCurveTo(fx, noseY + headR * 0.052, fx - headR * 0.068, noseY - headR * 0.024)
      ctx.fill()

      ctx.strokeStyle = ink
      ctx.lineWidth = Math.max(1.5, k * 0.0115)
      const mouthTop = noseY + headR * 0.042
      const scoopY = noseY + headR * 0.115
      ctx.beginPath()
      ctx.moveTo(fx, mouthTop)
      ctx.lineTo(fx, scoopY)
      ctx.quadraticCurveTo(fx - headR * 0.055, scoopY + headR * 0.08, fx - headR * 0.11, scoopY + headR * 0.012)
      ctx.moveTo(fx, scoopY)
      ctx.quadraticCurveTo(fx + headR * 0.055, scoopY + headR * 0.08, fx + headR * 0.11, scoopY + headR * 0.012)
      ctx.stroke()

      ctx.restore()
      ctx.restore()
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
      s.lookX += (s.targetLookX - s.lookX) * (1 - Math.exp(-dt * 10))
      s.lookY += (s.targetLookY - s.lookY) * (1 - Math.exp(-dt * 10))
      s.hover += (s.targetHover - s.hover) * (1 - Math.exp(-dt * 8))
      s.bounceVel += (-s.bounce * 180 - s.bounceVel * 14) * dt
      s.bounce += s.bounceVel * dt
      s.earTwitchL *= Math.exp(-dt * 12)
      s.earTwitchR *= Math.exp(-dt * 12)
      if (s.scatterPulse) {
        s.scatterPulse = false
        scatterGrid(340)
        spawnSparks(now, 4)
      }
      const purringNow = now < s.purrUntil
      s.purr += ((purringNow ? 1 : 0) - s.purr) * (1 - Math.exp(-dt * 7))
      if (wasPurring && !purringNow) {
        wasPurring = false
        setPurring(false)
        setCaption("tap to pet")
      }
      if (now > s.nextBlink) {
        s.blinkUntil = now + 145
        s.nextBlink = now + 2600 + Math.random() * 2800
      }
      if (now > s.nextTwitch) {
        if (Math.random() > 0.5) s.earTwitchL = 1
        else s.earTwitchR = 1
        s.nextTwitch = now + 2400 + Math.random() * 3400
      }
      const radius = Math.max(40, Math.min(width, height) * 0.22)
      const radiusSq = radius * radius
      const damping = Math.exp(-9 * dt)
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

    const petAtNow = () => {
      const now = performance.now()
      const s = stateRef.current
      s.petCount += 1
      s.purrUntil = now + 2400
      s.bounceVel = 2.9
      s.earTwitchL = 1
      s.earTwitchR = -1
      wasPurring = true
      setPurring(true)
      setCaption(PURR_LINES[(s.petCount - 1) % PURR_LINES.length])
      scatterGrid(210)
      spawnSparks(now, 3)
      if (reduce.matches) {
        s.purr = 1
        draw(now)
      }
    }
    triggerPetRef.current = petAtNow

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const s = stateRef.current
      s.targetLookX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2))
      s.targetLookY = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2))
      const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom
      s.targetHover = inside ? 1 : 0
      s.pointer.x = e.clientX - rect.left
      s.pointer.y = e.clientY - rect.top
      s.pointer.active = inside
    }

    const onPointerLeave = () => {
      const s = stateRef.current
      s.targetHover = 0
      s.pointer.active = false
      s.targetLookX = 0
      s.targetLookY = 0
    }

    const onPointerDown = () => petAtNow()
    const onReboot = () => {
      stateRef.current.bounceVel = 3.2
      stateRef.current.scatterPulse = true
      start()
    }

    const ro = new ResizeObserver(() => {
      buildGrid()
      draw(performance.now())
    })
    ro.observe(canvas)
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) start()
      else {
        running = false
        cancelAnimationFrame(raf)
      }
    }, { threshold: 0 })
    io.observe(canvas)

    canvas.addEventListener("pointerdown", onPointerDown)
    canvas.addEventListener("pointerleave", onPointerLeave)
    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("stack:reboot", onReboot)
    reduce.addEventListener("change", start)
    buildGrid()
    draw(performance.now())
    start()

    return () => {
      running = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      canvas.removeEventListener("pointerdown", onPointerDown)
      canvas.removeEventListener("pointerleave", onPointerLeave)
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("stack:reboot", onReboot)
      reduce.removeEventListener("change", start)
    }
  }, [])

  return (
    <div className="cat2d-wrap">
      <canvas
        ref={canvasRef}
        className="cat2d-canvas"
        aria-label="Interactive 2D cat inside an ASCII field. Move cursor to make it watch or tap to pet."
        role="img"
      />
      <button type="button" className="cat2d-caption" data-purr={purring} onClick={() => triggerPetRef.current()}>
        <span aria-live="polite">{caption}</span>
      </button>
    </div>
  )
}
