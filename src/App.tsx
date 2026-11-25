import { useLayoutEffect, type ReactNode } from "react"
import { Cat2D } from "./components/Cat2D"
import { DepthRail } from "./components/DepthRail"
import { ArrowDown, Star } from "./components/Glyphs"
import {
  about,
  hooks,
} from "./content"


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

  useLayoutEffect(() => {
    const scrollToHash = (smooth: boolean) => {
      const id = window.location.hash.slice(1)
      if (!id) return
      const target = document.getElementById(id)
      if (!target) return
      const margin = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0
      const top = target.getBoundingClientRect().top + window.scrollY - margin
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      window.scrollTo({ top, behavior: smooth && !reduce ? "smooth" : "instant" })
      const heading = target.querySelector<HTMLElement>("h1, h2")
      ;(heading ?? target).focus({ preventScroll: true })
    }

    scrollToHash(false)
    const onHash = () => scrollToHash(true)
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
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
                @AxionAOSP · device &amp; kernel trees · Linux C drivers · browser tools
              </p>
            </div>

            <div className="cover-field-wrap">
              <Cat2D />
            </div>
          </div>

          <div className="cover-foot">
            <p className="cover-note">{about.quote}</p>
            <div className="cover-actions">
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

      </main>
    </div>
  )
}
