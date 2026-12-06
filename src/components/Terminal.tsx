import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react"
import { about, deviceTrees, hobbies } from "../content"

type Line = {
  kind: "boot" | "cmd" | "out" | "muted"
  text: string
}

const sections = [
  { id: "about", label: "about" },
  { id: "interface", label: "userspace" },
  { id: "platform", label: "framework" },
  { id: "kernel", label: "kernel" },
  { id: "hobbies", label: "hobbies" },
  { id: "contact", label: "links" },
]

const externalTargets: Record<string, string> = {
  github: "https://github.com/rajdeep-3305",
  axion: "https://github.com/AxionAOSP",
  rubyx: "https://github.com/rubyx-prjkt",
  veyloglyph: "https://rajdeep-3305.github.io/veyloglyph/",
  runedact: "https://runedact.onrender.com/",
  ringbuf: "https://github.com/rajdeep-3305/linux-ringbuf-driver",
  telegram: "https://t.me/casanova_3305",
}

const commands = [
  "help",
  "ls",
  "cd",
  "cat",
  "meow",
  "repos",
  "open",
  "neofetch",
  "uname",
  "dmesg",
  "scatter",
  "whoami",
  "clear",
  "exit",
]

const bootLines: Line[] = [
  { kind: "boot", text: "[    0.000000] rajdeep-3305: userspace -> framework -> kernel" },
  { kind: "boot", text: "[    0.000000] rubyx: kernel_xiaomi_mt6877 (4.19.325-cip)" },
  { kind: "boot", text: "[    0.000000] ringbuf: 4 channels x 64 KiB ready" },
  { kind: "muted", text: "type help · Tab autocompletes · ↑/↓ history" },
]

const prompt = "rajdeep@rubyx:~$"

function sectionFor(value: string) {
  const key = value.toLowerCase()
  return sections.find((section) => section.id === key || section.label === key)
}

export function ConsoleButton({ onOpen, className }: { onOpen: () => void; className?: string }) {
  return (
    <button
      type="button"
      className={className ? `console-trigger ${className}` : "console-trigger"}
      onClick={onOpen}
      aria-keyshortcuts="` ? Control+k Meta+k"
      title="Open console (` or ? or Ctrl+K)"
    >
      Console
      <span className="console-key" aria-hidden="true">
        `
      </span>
    </button>
  )
}

export function Terminal({ open, onOpen, onClose }: { open: boolean; onOpen: () => void; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const [lines, setLines] = useState<Line[]>(bootLines)
  const [value, setValue] = useState("")
  const [history, setHistory] = useState<string[]>([])
  const [histIndex, setHistIndex] = useState(-1)
  const restoreRef = useRef<HTMLElement | null>(null)
  const skipRestoreRef = useRef(false)

  const consoleTrigger = () => document.querySelector<HTMLElement>(".console-trigger")

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        if (open) onClose()
        else onOpen()
        return
      }
      if (open || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return
      }
      if (event.key === "`" || event.key === "?") {
        event.preventDefault()
        onOpen()
      }
    }

    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose, onOpen, open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      const active = document.activeElement
      restoreRef.current =
        active instanceof HTMLElement && active !== document.body && active.isConnected
          ? active
          : consoleTrigger()
      skipRestoreRef.current = false
      dialog.showModal()
      requestAnimationFrame(() => inputRef.current?.focus())
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [lines, open])

  const append = (next: Line[]) => setLines((current) => [...current, ...next])

  const openSection = (id: string) => {
    skipRestoreRef.current = true
    onClose()
    window.setTimeout(() => {
      const target = document.getElementById(id)
      if (!target) return
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      target.scrollIntoView({ block: "start", behavior: reduce ? "instant" : "smooth" })
    }, 80)
  }

  const handleDialogClose = () => {
    onClose()
    if (skipRestoreRef.current) {
      skipRestoreRef.current = false
      return
    }
    const target =
      restoreRef.current && restoreRef.current.isConnected
        ? restoreRef.current
        : consoleTrigger()
    restoreRef.current = null
    requestAnimationFrame(() => target?.focus())
  }

  const run = (raw: string) => {
    const command = raw.trim()
    if (!command) return

    setHistory((prev) => (prev[prev.length - 1] === command ? prev : [...prev, command]))
    setHistIndex(-1)

    const next: Line[] = [{ kind: "cmd", text: `${prompt} ${command}` }]
    const parts = command.split(/\s+/)
    const name = parts[0].toLowerCase()
    const arg = parts[1]

    if (name === "help") {
      next.push(
        { kind: "out", text: "ls [-la]        list sections and dotfiles" },
        { kind: "out", text: "cd <section>    jump to a section" },
        { kind: "out", text: "cat <file>      read about | hobbies | .books | .quote | .orgs | .trees" },
        { kind: "out", text: "repos           list public GitHub projects" },
        { kind: "out", text: "open <target>   open github | axion | rubyx | veyloglyph | runedact | ringbuf" },
        { kind: "out", text: "neofetch        device & GitHub summary" },
        { kind: "out", text: "dmesg           recent things I shipped or fixed" },
        { kind: "out", text: "scatter         burst the cover field" },
        { kind: "out", text: "uname / whoami  kernel & handle info" },
        { kind: "out", text: "clear / exit    clear log or close console" },
      )
    } else if (name === "ls") {
      const dirs = sections.map((s) => `${s.label}/`).join("  ")
      if (arg === "-la" || arg === "-a" || arg === "-l") {
        next.push(
          { kind: "out", text: dirs },
          { kind: "out", text: "about  hobbies  .books  .quote  .orgs  .trees" },
        )
      } else {
        next.push({ kind: "out", text: dirs })
      }
    } else if (name === "cd") {
      if (!arg) {
        next.push({ kind: "out", text: "cd: missing section. Try: cd kernel" })
      } else {
        const section = sectionFor(arg)
        if (!section) {
          next.push({ kind: "out", text: `cd: no such section: ${arg}` })
        } else {
          setLines((current) => [...current, ...next])
          setValue("")
          openSection(section.id)
          return
        }
      }
    } else if (name === "cat" && !arg) {
      next.push(
        { kind: "out", text: "  /\\_/\\" },
        { kind: "out", text: " ( o.o )  mrrp. (try: cat about)" },
        { kind: "out", text: "  > ^ <" },
      )
    } else if (name === "meow" || name === "pspsps") {
      next.push(
        { kind: "out", text: "  /\\_/\\  *" },
        { kind: "out", text: " ( ^.^ )  purr…" },
        { kind: "out", text: "  > ◡ <" },
      )
    } else if (name === "cat") {
      if (arg === "about") {
        next.push({ kind: "out", text: about.body })
      } else if (arg === "hobbies") {
        next.push(
          { kind: "out", text: hobbies.lead },
          { kind: "out", text: `music: ${hobbies.music.line}` },
        )
      } else if (arg === ".books") {
        hobbies.reading.forEach((entry) => {
          next.push({ kind: "out", text: `${entry.author.padEnd(20)} ${entry.titles.join(" · ")}` })
        })
      } else if (arg === ".quote") {
        next.push({ kind: "out", text: about.quote })
      } else if (arg === ".orgs") {
        next.push({ kind: "out", text: "AxionAOSP · AxionAOSP-devices · rubyx-prjkt · gta4xl-unified" })
      } else if (arg === ".trees") {
        deviceTrees.forEach((tree) => {
          next.push({ kind: "out", text: `${tree.name.padEnd(16)} ${tree.target}` })
        })
      } else {
        next.push({ kind: "out", text: `cat: ${arg}: no such file` })
      }
    } else if (name === "repos") {
      next.push(
        { kind: "out", text: "veyloglyph             local-first ASCII portrait studio (JS/WebGL)" },
        { kind: "out", text: "Runedact               sandboxed Python DSA mentor (FastAPI)" },
        { kind: "out", text: "linux-ringbuf-driver   4-ch Linux char driver (C, GPL-2.0)" },
        { kind: "out", text: "android-porting-guide  ROM / GSI / recovery notes (25★)" },
        { kind: "out", text: "rubyx-prjkt            Redmi Note 12 Pro 5G device & kernel trees" },
      )
    } else if (name === "open") {
      const target = arg?.toLowerCase()
      if (!target || !externalTargets[target]) {
        next.push({
          kind: "out",
          text: `open: pick one of: ${Object.keys(externalTargets).join(", ")}`,
        })
      } else {
        window.open(externalTargets[target], "_blank", "noopener,noreferrer")
        next.push({ kind: "muted", text: `opened ${externalTargets[target]}` })
      }
    } else if (name === "scatter") {
      window.dispatchEvent(new CustomEvent("stack:reboot"))
      next.push({ kind: "muted", text: "scattered cover field" })
    } else if (name === "whoami") {
      next.push({ kind: "out", text: `rajdeep-3305 (${about.location})` })
    } else if (name === "uname") {
      next.push({ kind: "out", text: "Linux rubyx 4.19.325-cip136 #1 SMP PREEMPT aarch64 MT6877" })
    } else if (name === "neofetch") {
      next.push(
        { kind: "out", text: "rajdeep@rubyx" },
        { kind: "out", text: "-------------" },
        { kind: "out", text: "OS:     AxionOS 2.9 Noesis (AOSP)" },
        { kind: "out", text: "Host:   Redmi Note 12 Pro 5G (MT6877)" },
        { kind: "out", text: "Kernel: 4.19.325-cip + epoll_pwait2 + KSU-Next" },
        { kind: "out", text: "Repos:  veyloglyph, Runedact, linux-ringbuf-driver" },
        { kind: "out", text: "Orgs:   AxionAOSP, rubyx-prjkt, gta4xl-unified" },
      )
    } else if (name === "dmesg") {
      next.push(
        { kind: "boot", text: "[    0.140211] axion_sdk: stopped SystemUI restart from rebooting system_server" },
        { kind: "boot", text: "[    0.294810] am: excluded non-cached & foreground siblings from freezer" },
        { kind: "boot", text: "[    0.418002] frameworks_av: wired AC4Tbl params, kept SW Atmos awake" },
        { kind: "boot", text: "[    0.772940] ringbuf: 4 x 64 KiB channels, sysfs stats online" },
        { kind: "boot", text: "[    1.004128] mt6877: merged v4.19.325-cip136 + MIUI/Leica cam trees" },
      )
    } else if (name === "clear") {
      setLines([])
      setValue("")
      return
    } else if (name === "exit" || name === "quit") {
      setValue("")
      onClose()
      return
    } else {
      next.push({ kind: "out", text: `sh: ${name}: command not found. Type help.` })
    }

    append(next)
    setValue("")
  }

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowUp") {
      if (!history.length) return
      event.preventDefault()
      const nextIndex = histIndex === -1 ? history.length - 1 : Math.max(0, histIndex - 1)
      setHistIndex(nextIndex)
      setValue(history[nextIndex])
    } else if (event.key === "ArrowDown") {
      if (histIndex === -1) return
      event.preventDefault()
      if (histIndex >= history.length - 1) {
        setHistIndex(-1)
        setValue("")
      } else {
        const nextIndex = histIndex + 1
        setHistIndex(nextIndex)
        setValue(history[nextIndex])
      }
    } else if (event.key === "Tab") {
      event.preventDefault()
      const trimmed = value.trimStart()
      const parts = trimmed.split(/\s+/)
      if (parts.length <= 1) {
        const match = commands.find((cmd) => cmd.startsWith(parts[0].toLowerCase()))
        if (match) setValue(match + (["cd", "cat", "open"].includes(match) ? " " : ""))
      } else if (parts[0].toLowerCase() === "cd") {
        const partial = parts[1].toLowerCase()
        const match = sections.find((s) => s.label.startsWith(partial) || s.id.startsWith(partial))
        if (match) setValue(`cd ${match.label}`)
      } else if (parts[0].toLowerCase() === "cat") {
        const files = ["about", "hobbies", ".books", ".quote", ".orgs", ".trees"]
        const match = files.find((f) => f.startsWith(parts[1]))
        if (match) setValue(`cat ${match}`)
      } else if (parts[0].toLowerCase() === "open") {
        const partial = parts[1].toLowerCase()
        const match = Object.keys(externalTargets).find((t) => t.startsWith(partial))
        if (match) setValue(`open ${match}`)
      }
    }
  }

  const onFormSubmit = (event: FormEvent) => {
    event.preventDefault()
    run(value)
  }

  return (
    <dialog
      ref={dialogRef}
      className="terminal"
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose()
      }}
    >
      <div className="terminal-panel">
        <div className="terminal-head">
          <span id={titleId}>rajdeep@rubyx · console</span>
          <button type="button" className="terminal-close" onClick={onClose}>
            Close
          </button>
        </div>

        <div
          ref={logRef}
          className="terminal-log"
          role="log"
          aria-live="polite"
          aria-relevant="additions"
        >
          {lines.map((line, index) => (
            <p key={index} className={`terminal-line terminal-${line.kind}`}>
              {line.text}
            </p>
          ))}
        </div>

        <form className="terminal-form" onSubmit={onFormSubmit}>
          <label className="sr-only" htmlFor="terminal-input">
            Console command
          </label>
          <span className="terminal-prompt" aria-hidden="true">
            {prompt}
          </span>
          <input
            ref={inputRef}
            id="terminal-input"
            name="command"
            className="terminal-input"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={onInputKeyDown}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-describedby="terminal-help"
          />
          <span id="terminal-help" className="sr-only">
            Type help, repos, neofetch, dmesg, ls, or cd kernel. Press Escape to close.
          </span>
        </form>
      </div>
    </dialog>
  )
}
