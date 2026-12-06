import { useLayoutEffect, useState, type ReactNode } from "react"
import { AsciiField } from "./components/AsciiField"
import { Cat2D } from "./components/Cat2D"
import { DepthRail } from "./components/DepthRail"
import { ArrowDown, ArrowUpRight, Star } from "./components/Glyphs"
import { HintLadder } from "./components/HintLadder"
import { RingBuffer } from "./components/RingBuffer"
import { ConsoleButton, Terminal } from "./components/Terminal"
import { VeyloglyphPreview } from "./components/VeyloglyphPreview"
import {
  about,
  axionOrg,
  contactLinks,
  deviceTrees,
  frameworkFixes,
  hobbies,
  hooks,
  kernelTree,
  pollSource,
  portingGuides,
  ringbuf,
  runedact,
  veyloglyph,
} from "./content"

function ExternalLink({
  href,
  children,
  className,
  context,
}: {
  href: string
  children: ReactNode
  className?: string
  context?: string
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className ? `text-link ${className}` : "text-link"}
    >
      {children}
      <ArrowUpRight className="text-link-arrow" />
      <span className="sr-only">
        {context ? ` — ${context}` : ""} (opens in a new tab)
      </span>
    </a>
  )
}

function Section({
  id,
  rail,
  kicker,
  titleId,
  hook,
  tone = "paper",
  children,
}: {
  id: string
  rail: string
  kicker: string
  titleId: string
  hook: string
  tone?: "paper" | "ink"
  children: ReactNode
}) {
  return (
    <section id={id} aria-labelledby={titleId} className={`section tone-${tone}`}>
      <div className="section-rail" aria-hidden="true">
        <div className="section-rail-inner">
          <span className="rail-title">{rail}</span>
        </div>
      </div>

      <div className="section-body">
        <div className="section-inner">
          <p className="kicker">{kicker}</p>
          {children}
          <p className="section-hook">
            <Star className="hook-star" />
            <span>{hook}</span>
          </p>
        </div>
      </div>
    </section>
  )
}

export default function App() {
  const [terminalOpen, setTerminalOpen] = useState(false)
  const [openNotes, setOpenNotes] = useState<Record<string, boolean>>({})

  const allNotesOpen = frameworkFixes.every((fix) => openNotes[fix.href])

  const toggleNote = (href: string) => {
    setOpenNotes((current) => ({ ...current, [href]: !current[href] }))
  }

  const toggleAllNotes = () => {
    const next = !allNotesOpen
    setOpenNotes(Object.fromEntries(frameworkFixes.map((fix) => [fix.href, next])))
  }

  useLayoutEffect(() => {
    const prefersReducedMotion = () =>
      window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const focusAfterScroll = (target: HTMLElement) => {
      const heading = target.querySelector<HTMLElement>("h1, h2")
      ;(heading ?? target).focus({ preventScroll: true })
    }

    const scrollToTarget = (id: string, smooth: boolean, moveFocus: boolean) => {
      const target = document.getElementById(id)
      if (!target) return
      const margin = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0
      const top = id === "top" ? 0 : target.getBoundingClientRect().top + window.scrollY - margin
      const animate = smooth && !prefersReducedMotion()
      window.scrollTo({ top, behavior: animate ? "smooth" : "instant" })

      if (!moveFocus) return
      if (!animate) {
        focusAfterScroll(target)
        return
      }
      // Defer focus until smooth scroll finishes so mobile browsers do not abort scrolling
      let done = false
      const finish = () => {
        if (done) return
        done = true
        window.removeEventListener("scrollend", finish)
        focusAfterScroll(target)
      }
      window.addEventListener("scrollend", finish, { once: true })
      window.setTimeout(finish, 700)
    }

    const scrollToHash = (smooth: boolean) => {
      const id = window.location.hash.slice(1)
      if (!id) return
      scrollToTarget(id, smooth, true)
    }

    const onAnchorClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]')
      if (!link) return
      const id = link.getAttribute("href")?.slice(1)
      if (!id || !document.getElementById(id)) return

      event.preventDefault()
      if (id === "top") {
        if (window.location.hash) {
          window.history.pushState(null, "", window.location.pathname + window.location.search)
        }
      } else if (window.location.hash !== `#${id}`) {
        window.history.pushState(null, "", `#${id}`)
      }
      scrollToTarget(id, true, event.detail === 0)
    }

    scrollToHash(false)
    const onHash = () => scrollToHash(true)
    document.addEventListener("click", onAnchorClick)
    window.addEventListener("hashchange", onHash)
    return () => {
      document.removeEventListener("click", onAnchorClick)
      window.removeEventListener("hashchange", onHash)
    }
  }, [])

  return (
    <div id="top">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <DepthRail />

      <header id="cover" className="cover" aria-labelledby="cover-title">
        <div className="cover-inner">
          <div className="cover-top">
            <span>Rajdeep Biswas</span>
            <span>{about.location}</span>
          </div>

          <div className="cover-main">
            <div className="cover-copy">
              <p className="cover-kicker">{about.handle}</p>
              <h1 id="cover-title" className="cover-title" tabIndex={-1}>
                I build where Android meets the kernel.
              </h1>
              <p className="cover-sub">
                <span className="nowrap">@AxionAOSP ·</span>{" "}
                <span className="nowrap">device &amp; kernel trees ·</span>{" "}
                <span className="nowrap">Linux C drivers ·</span>{" "}
                <span className="nowrap">browser tools</span>
              </p>
            </div>

            <div className="cover-field-wrap">
              <Cat2D />
            </div>
          </div>

          <div className="cover-foot">
            <p className="cover-note">{about.quote}</p>
            <div className="cover-actions">
              <ConsoleButton onOpen={() => setTerminalOpen(true)} />
              <a className="cover-start" href="#about">
                Scroll down
                <ArrowDown className="cover-start-arrow" />
              </a>
            </div>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <Section
          id="about"
          rail="About"
          kicker={about.handle}
          titleId="about-title"
          hook={hooks.about}
        >
          <div className="about-grid">
            <div>
              <h2 id="about-title" className="section-title" tabIndex={-1}>
                {about.lead}
              </h2>
            </div>

            <div className="about-copy">
              <p className="section-lead">{about.body}</p>
              <dl className="build-plate">
                {about.bench.map((item) => (
                  <div key={item.label}>
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </Section>

        <Section
          id="interface"
          rail="Userspace"
          kicker="userspace"
          titleId="interface-title"
          hook={hooks.interface}
        >
          <div className="section-head">
            <h2 id="interface-title" className="section-title" tabIndex={-1}>
              Things I built to poke at.
            </h2>
            <p className="section-lead">
              A browser ASCII studio, a resource-capped Python sandbox, and porting notes that grew
              bigger than planned.
            </p>
          </div>

          <div className="feature feature--split">
            <VeyloglyphPreview />

            <div className="feature-copy">
              <p className="mono-label">Veyloglyph</p>
              <h3 className="feature-title">Characters become presence.</h3>
              <p>
                A local-first ASCII portrait studio in vanilla JS and WebGL. Pick a photo or camera,
                switch alphabets or spell phrases across the grid, mark eyes to blink, and export
                PNG or looping video without a backend.
              </p>
              <p className="mono-note">Zero dependencies · 4 alphabets · 5 palettes · offline PWA</p>
              <div className="link-row">
                <ExternalLink href={veyloglyph.href}>Open studio</ExternalLink>
                <ExternalLink href={veyloglyph.source} context="Veyloglyph">
                  Source
                </ExternalLink>
              </div>
            </div>
          </div>

          <div className="feature">
            <div className="feature-copy">
              <p className="mono-label">Runedact</p>
              <h3 className="feature-title">A hint, never the answer.</h3>
              <p>
                A FastAPI Python sandbox with an embedded DSA mentor. Code runs in a subprocess
                under strict <code>setrlimit</code> bounds, passes through an AST complexity check,
                and gets a three-tier hint guarded against leaking solutions.
              </p>
              <p className="mono-note">{runedact.limits}</p>
              <p className="mono-note">{runedact.coldStart}</p>
              <div className="link-row">
                <ExternalLink href={runedact.href}>Open Runedact</ExternalLink>
                <ExternalLink href={runedact.source} context="Runedact">
                  Source
                </ExternalLink>
              </div>
            </div>

            <HintLadder />
          </div>

          <div className="notes-strip">
            <div className="notes-item">
              <p className="mono-label">
                {portingGuides.main.name} · {portingGuides.main.stars} ★
              </p>
              <p>{portingGuides.main.line}</p>
              <ExternalLink href={portingGuides.main.href}>Read the guide</ExternalLink>
            </div>
            <div className="notes-item">
              <p className="mono-label">
                {portingGuides.bbk.name} · {portingGuides.bbk.stars} ★
              </p>
              <p>{portingGuides.bbk.line}</p>
              <ExternalLink href={portingGuides.bbk.href}>Read BBK notes</ExternalLink>
            </div>
          </div>
        </Section>

        <Section
          id="platform"
          rail="Framework"
          kicker="framework & trees"
          titleId="platform-title"
          hook={hooks.platform}
        >
          <div className="section-head">
            <h2 id="platform-title" className="section-title" tabIndex={-1}>
              The framework is where the weird bugs hide.
            </h2>
            <p className="section-lead">
              Most commits aren&apos;t flashy features. They&apos;re boost handles surviving restarts,
              audio effects staying awake across lifecycles, or sibling processes that shouldn&apos;t
              have been frozen.
            </p>
          </div>

          <div className="proof">
            <div className="proof-head">
              <span>Things fixed in @AxionAOSP</span>
              <button type="button" className="proof-toggle-all" onClick={toggleAllNotes}>
                {allNotesOpen ? "hide notes" : "show notes"}
              </button>
            </div>
            {frameworkFixes.map((fix) => {
              const expanded = Boolean(openNotes[fix.href])
              return (
                <div key={fix.href} className="proof-item">
                  <div className="proof-line-wrap">
                    <a
                      href={fix.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="proof-row"
                    >
                      <span className="proof-repo">
                        <span className="proof-name">{fix.repo}</span>{" "}
                        <span className="proof-stat">
                          <span className="proof-pr">{fix.pr}</span>{" "}
                          <span className="proof-diff">{fix.diff}</span>
                        </span>
                      </span>
                      <span className="proof-line">{fix.line}</span>
                      <ArrowUpRight className="proof-arrow" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                    <button
                      type="button"
                      className="proof-note-btn"
                      aria-expanded={expanded}
                      aria-label={`${expanded ? "Hide" : "Show"} technical note for ${fix.repo} ${fix.pr}`}
                      onClick={() => toggleNote(fix.href)}
                    >
                      {expanded ? "−" : "+"}
                    </button>
                  </div>
                  {expanded ? <p className="proof-note">{fix.note}</p> : null}
                </div>
              )
            })}
          </div>

          <p className="count-line">
            {axionOrg.line}{" "}
            <ExternalLink href={axionOrg.href}>AxionAOSP</ExternalLink>{" "}
            <ExternalLink href={axionOrg.searchHref}>All PRs</ExternalLink>
          </p>

          <div className="trees-grid">
            {deviceTrees.map((tree) => (
              <article key={tree.name} className="tree-card">
                <p className="mono-label">{tree.name}</p>
                <p className="tree-target">{tree.target}</p>
                <p className="tree-line">{tree.line}</p>
                <div className="link-row">
                  <ExternalLink href={tree.href} context={tree.name}>
                    Org / repo
                  </ExternalLink>
                  <ExternalLink href={tree.secondaryHref}>{tree.secondaryLabel}</ExternalLink>
                </div>
              </article>
            ))}
          </div>
        </Section>

        <Section
          id="kernel"
          rail="Kernel"
          kicker="kernel"
          titleId="kernel-title"
          hook={hooks.kernel}
          tone="ink"
        >
          <div className="section-head">
            <h2 id="kernel-title" className="section-title" tabIndex={-1}>
              Four ring buffers and an ageing 4.19 tree.
            </h2>
            <p className="section-lead">
              On one side, a 677-line Linux character driver written from scratch for wait queues,
              epoll, ioctl, and sysfs telemetry. On the other, keeping Xiaomi&apos;s MT6877 4.19
              kernel moving with CIP merges and KernelSU branches.
            </p>
          </div>

          <div className="kernel-grid">
            <RingBuffer />

            <div className="code-frame">
              <div className="code-head">
                <span>ringbuf_driver.c</span>
                <span>
                  {ringbuf.licence} · {ringbuf.lines} lines
                </span>
              </div>
              <div
                role="region"
                aria-label="ringbuf_poll source excerpt"
                tabIndex={0}
                className="code-scroll"
              >
                <pre>
                  <code>{pollSource}</code>
                </pre>
              </div>
              <p className="code-note">
                Lock-free snapshot: <code>chan-&gt;count</code> is read once; writes wake{" "}
                <code>read_queue</code> and reads wake <code>write_queue</code>.
              </p>
            </div>
          </div>

          <div className="kernel-foot">
            <p className="mono-note">
              Interactive model matches <code>ringbuf_poll</code> and the 80% sysfs watermark.
            </p>
            <ExternalLink href={ringbuf.href}>Read linux-ringbuf-driver</ExternalLink>
          </div>

          <div className="kernel-tree">
            <p className="mono-label">kernel_xiaomi_mt6877</p>
            <p>{kernelTree.line}</p>
            <div className="link-row">
              <ExternalLink href={kernelTree.href}>MT6877 tree</ExternalLink>
              <ExternalLink href={kernelTree.ksuHref}>KernelSU-Next fork</ExternalLink>
            </div>
          </div>
        </Section>

        <Section
          id="hobbies"
          rail="Hobbies"
          kicker="offline"
          titleId="hobbies-title"
          hook={hooks.hobbies}
        >
          <div className="section-head">
            <h2 id="hobbies-title" className="section-title" tabIndex={-1}>
              When the terminal is closed.
            </h2>
            <p className="section-lead">{hobbies.lead}</p>
          </div>

          <div className="hobbies-grid">
            <div className="hobbies-aside">
              <article className="hobby-card">
                <p className="mono-label">{hobbies.music.label}</p>
                <h3 className="hobby-title">{hobbies.music.title}</h3>
                <p className="hobby-body">{hobbies.music.line}</p>
              </article>

              <article className="hobby-card">
                <p className="mono-label">{hobbies.cats.label}</p>
                <h3 className="hobby-title">{hobbies.cats.title}</h3>
                <p className="hobby-body">{hobbies.cats.line}</p>
              </article>
            </div>

            <div className="bookshelf">
              <div className="bookshelf-head">
                <span className="mono-label">Reading</span>
                <span className="mono-note">Kafka · Dostoevsky · Nietzsche</span>
              </div>

              <ul className="books-list">
                {hobbies.reading.map((entry, index) => (
                  <li key={entry.author} className="book-row">
                    <span className="book-index">{String(index + 1).padStart(2, "0")}</span>
                    <div className="book-meta">
                      <p className="book-author">{entry.author}</p>
                      <p className="book-titles">
                        {entry.titles.map((title, titleIndex) => (
                          <span key={title}>
                            <em>{title}</em>
                            {titleIndex < entry.titles.length - 1 ? " · " : ""}
                          </span>
                        ))}
                      </p>
                      <p className="book-note">{entry.note}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Section>
      </main>

      <footer id="contact" aria-labelledby="contact-title" className="contact">
        <div className="contact-inner">
          <div className="contact-head">
            <p className="kicker">reboot</p>
            <div className="contact-title-row">
              <h2 id="contact-title" className="contact-title" tabIndex={-1}>
                Re­boot.
              </h2>
              <div className="contact-field-wrap">
                <AsciiField shape="star" revealOnView />
              </div>
            </div>
            <p className="section-lead">
              Still breaking builds on MT6877 and digging around AOSP. Everything I ship or
              experiment with lives on GitHub.
            </p>
          </div>

          <ul className="contact-list">
            {contactLinks.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-row"
                >
                  <span className="contact-label">{link.label}</span>
                  <span className="contact-value">{link.value}</span>
                  <ArrowUpRight className="contact-arrow" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>

          <div className="contact-foot">
            <span>Rajdeep Biswas · {about.location}</span>
            <div className="contact-foot-actions">
              <ConsoleButton onOpen={() => setTerminalOpen(true)} />
              <a href="#top">Back to the top ↑</a>
            </div>
          </div>
        </div>
      </footer>

      <Terminal
        open={terminalOpen}
        onOpen={() => setTerminalOpen(true)}
        onClose={() => setTerminalOpen(false)}
      />
    </div>
  )
}
