import { useState } from "react"

const CAPACITY = 64
const BYTES_PER_SLOT = 1024
const WATERMARK_PCT = 80

type Channel = {
  head: number
  tail: number
  count: number
  totalWritten: number
  totalRead: number
  watermarkHit: boolean
  slots: boolean[]
}

const blank = (): Channel => ({
  head: 0,
  tail: 0,
  count: 0,
  totalWritten: 0,
  totalRead: 0,
  watermarkHit: false,
  slots: Array<boolean>(CAPACITY).fill(false),
})

const initial = (): Channel[] => Array.from({ length: 4 }, blank)

export function RingBuffer() {
  const [channels, setChannels] = useState<Channel[]>(initial)
  const [active, setActive] = useState(0)
  const [view, setView] = useState<"model" | "sysfs">("model")

  const channel = channels[active]
  const canRead = channel.count > 0
  const canWrite = channel.count < CAPACITY
  const utilPct = Math.round((channel.count / CAPACITY) * 100)
  const highWatermark = utilPct >= WATERMARK_PCT

  const change = (fn: (value: Channel) => Channel) => {
    setChannels((current) => current.map((value, index) => (index === active ? fn(value) : value)))
  }

  const write = (amount: number) => {
    change((value) => {
      const slots = value.slots.slice()
      let { head, count, totalWritten } = value
      for (let step = 0; step < amount && count < CAPACITY; step++) {
        slots[head] = true
        head = (head + 1) % CAPACITY
        count++
        totalWritten++
      }
      const nextPct = Math.round((count / CAPACITY) * 100)
      return {
        ...value,
        head,
        count,
        totalWritten,
        watermarkHit: value.watermarkHit || nextPct >= WATERMARK_PCT,
        slots,
      }
    })
  }

  const read = (amount: number) => {
    change((value) => {
      const slots = value.slots.slice()
      let { tail, count, totalRead } = value
      for (let step = 0; step < amount && count > 0; step++) {
        slots[tail] = false
        tail = (tail + 1) % CAPACITY
        count--
        totalRead++
      }
      return { ...value, tail, count, totalRead, slots }
    })
  }

  const reset = () => change(blank)

  const mask =
    [canRead ? "EPOLLIN | EPOLLRDNORM" : "", canWrite ? "EPOLLOUT | EPOLLWRNORM" : ""]
      .filter(Boolean)
      .join(" | ") || "0"

  const status = `Channel ${active}: ${channel.count} of ${CAPACITY} slots (${utilPct}%). ${
    canRead ? "Readable" : "Empty"
  }; ${canWrite ? "writable" : "full"}. poll returns ${mask}.`

  return (
    <div className="ringbuf">
      <div className="ringbuf-head">
        <span>/dev/ringbuf{active} · {view}</span>
        <div className="rb-view-toggle" role="group" aria-label="Inspector mode">
          <button
            type="button"
            className="rb-view-btn"
            aria-pressed={view === "model"}
            onClick={() => setView("model")}
          >
            model
          </button>
          <button
            type="button"
            className="rb-view-btn"
            aria-pressed={view === "sysfs"}
            onClick={() => setView("sysfs")}
          >
            sysfs
          </button>
        </div>
      </div>

      <div className="ringbuf-channels" role="group" aria-label="Channel">
        {channels.map((value, index) => (
          <button
            key={index}
            type="button"
            className="rb-channel"
            aria-pressed={active === index}
            onClick={() => setActive(index)}
          >
            <span>ch {index}</span>
            <span>
              {value.count}/{CAPACITY}
            </span>
          </button>
        ))}
      </div>

      {view === "model" ? (
        <>
          <div className="rb-strip" aria-hidden="true">
            {channel.slots.map((filled, index) => (
              <span
                key={index}
                className={filled ? "rb-slot is-filled" : "rb-slot"}
                data-head={index === channel.head ? "true" : undefined}
                data-tail={index === channel.tail ? "true" : undefined}
              />
            ))}
          </div>

          <div className="rb-legend" aria-hidden="true">
            <span className="rb-key rb-key--head">head (top)</span>
            <span className="rb-key rb-key--tail">tail (bottom)</span>
            <span>{utilPct}% full</span>
          </div>

          <div className="rb-readout">
            <span>head {channel.head}</span>
            <span>tail {channel.tail}</span>
            <span data-warn={highWatermark}>
              {channel.count}/{CAPACITY} · wm {highWatermark ? "HIGH" : `${WATERMARK_PCT}%`}
            </span>
          </div>
        </>
      ) : (
        <pre className="rb-sysfs" aria-label="sysfs channel stats">
          <code>{[
            `$ cat /sys/class/ringbuf_class/ringbuf${active}/stats`,
            `Channel ID:          ${active}`,
            `Capacity:            ${CAPACITY * BYTES_PER_SLOT} bytes`,
            `Utilization:         ${channel.count * BYTES_PER_SLOT} bytes (${utilPct}%)`,
            `Watermark:           ${WATERMARK_PCT}% (${Math.round(CAPACITY * BYTES_PER_SLOT * 0.8)} bytes)`,
            `Head Offset:         ${channel.head * BYTES_PER_SLOT}`,
            `Tail Offset:         ${channel.tail * BYTES_PER_SLOT}`,
            `Total Written:       ${channel.totalWritten * BYTES_PER_SLOT} bytes`,
            `Total Read:          ${channel.totalRead * BYTES_PER_SLOT} bytes`,
            `High Watermark Hit:  ${channel.watermarkHit ? "YES" : "NO"}`,
          ].join("\n")}</code>
        </pre>
      )}

      <div className="rb-controls">
        <button type="button" onClick={() => write(8)} disabled={!canWrite}>
          write 8
        </button>
        <button type="button" onClick={() => write(1)} disabled={!canWrite}>
          write 1
        </button>
        <button type="button" onClick={() => read(8)} disabled={!canRead}>
          read 8
        </button>
        <button type="button" onClick={() => write(CAPACITY)} disabled={!canWrite}>
          fill
        </button>
        <button
          type="button"
          className="rb-reset"
          onClick={reset}
          disabled={
            channel.count === 0 &&
            channel.head === 0 &&
            channel.tail === 0 &&
            channel.totalWritten === 0
          }
        >
          reset
        </button>
      </div>

      <div className="rb-poll">
        <span>poll()</span>
        <div>
          <span data-on={canRead}>EPOLLIN | EPOLLRDNORM</span>
          <span data-on={canWrite}>EPOLLOUT | EPOLLWRNORM</span>
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>

      <p className="rb-note">
        Mirrors <code>ringbuf_poll</code> and <code>/sys/class/ringbuf_class/ringbuf{active}/stats</code>.
      </p>
    </div>
  )
}
