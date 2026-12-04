import { useEffect, useRef } from "react"
import { starPath } from "./Glyphs"

const GLYPHS = ["·", "+", "*", "×"]

type Shape = "monogram" | "star"

type Cell = {
  x: number
  y: number
  dx: number
  dy: number
  vx: number
  vy: number
  inside: boolean
  glyph: string
}

type Props = {
  shape?: Shape
  revealOnView?: boolean
  className?: string
}

type Geometry = {
  width: number
  height: number
  size: number
  cols: number
  rows: number
  step: number
  offsetX: number
  offsetY: number
  color: string
  cells: Cell[]
}

const SPRING = 70
const DAMPING = 9
const PUSH = 1400

function maskFor(shape: Shape, cols: number, rows: number) {
  const mask = document.createElement("canvas")
  mask.width = cols
  mask.height = rows
  const ctx = mask.getContext("2d")
  if (!ctx) return []

  ctx.fillStyle = "#fff"
  if (shape === "star") {
    ctx.save()
    ctx.translate(cols * 0.04, rows * 0.04)
    ctx.scale((cols * 0.92) / 100, (rows * 0.92) / 100)
    ctx.fill(new Path2D(starPath))
    ctx.restore()
  } else {
    ctx.font = `900 ${cols * 0.72}px "Geist Mono Variable", ui-monospace, monospace`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText("RB", cols / 2, rows / 2 + cols * 0.015)
  }

  const data = ctx.getImageData(0, 0, cols, rows).data
  const inside: boolean[] = []
  for (let index = 0; index < cols * rows; index++) {
    inside.push(data[index * 4 + 3] > 64)
  }
  return inside
}

function scatter(cells: Cell[], size: number) {
  for (const cell of cells) {
    const angle = Math.random() * Math.PI * 2
    const radius = size * (0.08 + Math.random() * 0.34)
    cell.dx = Math.cos(angle) * radius
    cell.dy = Math.sin(angle) * radius
    cell.vx = Math.cos(angle) * 40
    cell.vy = Math.sin(angle) * 40
  }
}

export function AsciiField({ shape = "monogram", revealOnView = false, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)")
    const pointer = { x: 0, y: 0, active: false }
    let geometry: Geometry | null = null
    let raf = 0
    let last = 0
    let running = false
    let visible = false
    let revealed = !revealOnView
    let cancelled = false

    const build = () => {
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const size = Math.min(rect.width, rect.height)
      const cols = size < 180 ? 23 : size < 340 ? 33 : size < 480 ? 39 : 57
      const rows = cols
      const step = size / cols
      const offsetX = (rect.width - size) / 2
      const offsetY = (rect.height - size) / 2
      const inside = maskFor(shape, cols, rows)
      const color = getComputedStyle(canvas).color || "rgb(242 240 235)"

      canvas.width = Math.round(rect.width * dpr)
      canvas.height = Math.round(rect.height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const cells: Cell[] = []
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          cells.push({
            x: offsetX + (col + 0.5) * step,
            y: offsetY + (row + 0.5) * step,
            dx: 0,
            dy: 0,
            vx: 0,
            vy: 0,
            inside: Boolean(inside[row * cols + col]),
            glyph: inside[row * cols + col]
              ? "#"
              : GLYPHS[(row * 3 + col * 2) % GLYPHS.length],
          })
        }
      }

      geometry = {
        width: rect.width,
        height: rect.height,
        size,
        cols,
        rows,
        step,
        offsetX,
        offsetY,
        color,
        cells,
      }
    }

    const draw = () => {
      if (!geometry) return
      const { width, height, size, step, color, cells } = geometry
      const radius = Math.max(36, size * 0.22)

      ctx.clearRect(0, 0, width, height)
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillStyle = color

      for (const pass of [false, true]) {
        ctx.font = `${step * (pass ? 0.86 : 0.56)}px "Geist Mono Variable", ui-monospace, monospace`
        for (const cell of cells) {
          if (cell.inside !== pass) continue
          const x = cell.x + cell.dx
          const y = cell.y + cell.dy
          let alpha = pass ? 1 : 0.12

          if (pointer.active) {
            const px = x - pointer.x
            const py = y - pointer.y
            const distance = Math.sqrt(px * px + py * py)
            if (distance < radius) alpha += (1 - distance / radius) * 0.28
          }

          ctx.globalAlpha = Math.max(0.04, Math.min(1, alpha))
          ctx.fillText(cell.glyph, x, y)
        }
      }

      ctx.globalAlpha = 1
    }

    const stepPhysics = (dt: number) => {
      if (!geometry) return false
      const { size, cells } = geometry
      const radius = Math.max(36, size * 0.22)
      const radiusSq = radius * radius
      let moving = false

      for (const cell of cells) {
        if (pointer.active) {
          const dx = cell.x + cell.dx - pointer.x
          const dy = cell.y + cell.dy - pointer.y
          const distanceSq = dx * dx + dy * dy
          if (distanceSq < radiusSq && distanceSq > 0.01) {
            const distance = Math.sqrt(distanceSq)
            const force = (1 - distance / radius) * PUSH
            cell.vx += (dx / distance) * force * dt
            cell.vy += (dy / distance) * force * dt
          }
        }

        cell.vx += -cell.dx * SPRING * dt
        cell.vy += -cell.dy * SPRING * dt
        const damping = Math.exp(-DAMPING * dt)
        cell.vx *= damping
        cell.vy *= damping
        cell.dx += cell.vx * dt
        cell.dy += cell.vy * dt

        if (
          Math.abs(cell.dx) > 0.05 ||
          Math.abs(cell.dy) > 0.05 ||
          Math.abs(cell.vx) > 0.5 ||
          Math.abs(cell.vy) > 0.5
        ) {
          moving = true
        }
      }

      return moving
    }

    const loop = (now: number) => {
      if (!running) return
      const dt = Math.min(0.034, Math.max(0.001, (now - last) / 1000))
      last = now
      const moving = stepPhysics(dt)
      draw()
      if (!moving) {
        running = false
        return
      }
      raf = requestAnimationFrame(loop)
    }

    const startLoop = () => {
      if (running || reduce.matches || !visible || document.hidden) return
      running = true
      last = performance.now()
      raf = requestAnimationFrame(loop)
    }

    const stopLoop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    const restart = () => {
      stopLoop()
      if (reduce.matches || !visible) draw()
      else startLoop()
    }

    const onReboot = () => {
      if (!geometry || reduce.matches) return
      scatter(geometry.cells, geometry.size)
      restart()
    }

    const setPointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      pointer.active = true
    }

    const pushAt = (x: number, y: number) => {
      if (!geometry) return
      const radius = Math.max(40, geometry.size * 0.24)
      const radiusSq = radius * radius
      for (const cell of geometry.cells) {
        const dx = cell.x + cell.dx - x
        const dy = cell.y + cell.dy - y
        const distanceSq = dx * dx + dy * dy
        if (distanceSq >= radiusSq || distanceSq < 0.01) continue
        const distance = Math.sqrt(distanceSq)
        const force = (1 - distance / radius) * 340
        cell.vx += (dx / distance) * force
        cell.vy += (dy / distance) * force
      }
    }

    const onPointerDown = (event: PointerEvent) => {
      setPointer(event)
      pushAt(pointer.x, pointer.y)
      startLoop()
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" && !pointer.active) return
      setPointer(event)
      startLoop()
    }

    const onPointerUp = () => {
      pointer.active = false
      startLoop()
    }

    const onPointerLeave = () => {
      pointer.active = false
      startLoop()
    }

    const onResize = () => {
      build()
      restart()
    }

    const onVisibility = () => {
      if (document.hidden) stopLoop()
      else if (visible) startLoop()
    }

    const onReduce = () => {
      stopLoop()
      pointer.active = false
      if (reduce.matches) draw()
      else startLoop()
    }

    const resizeObserver = new ResizeObserver(onResize)
    resizeObserver.observe(canvas)

    const intersection = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) {
          if (revealOnView && !revealed && !reduce.matches) {
            if (geometry) scatter(geometry.cells, geometry.size)
            revealed = true
          }
          if (reduce.matches) draw()
          else startLoop()
        } else {
          stopLoop()
        }
      },
      { threshold: 0 },
    )
    intersection.observe(canvas)

    canvas.addEventListener("pointerdown", onPointerDown)
    canvas.addEventListener("pointermove", onPointerMove)
    canvas.addEventListener("pointerup", onPointerUp)
    canvas.addEventListener("pointercancel", onPointerUp)
    canvas.addEventListener("pointerleave", onPointerLeave)
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("stack:reboot", onReboot)
    reduce.addEventListener("change", onReduce)

    build()
    restart()
    document.fonts.ready.then(() => {
      if (cancelled) return
      build()
      draw()
    })

    return () => {
      cancelled = true
      stopLoop()
      resizeObserver.disconnect()
      intersection.disconnect()
      canvas.removeEventListener("pointerdown", onPointerDown)
      canvas.removeEventListener("pointermove", onPointerMove)
      canvas.removeEventListener("pointerup", onPointerUp)
      canvas.removeEventListener("pointercancel", onPointerUp)
      canvas.removeEventListener("pointerleave", onPointerLeave)
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("stack:reboot", onReboot)
      reduce.removeEventListener("change", onReduce)
    }
  }, [revealOnView, shape])

  return <canvas ref={canvasRef} className={className ? `cover-field ${className}` : "cover-field"} aria-hidden="true" />
}
