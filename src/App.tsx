import { useLayoutEffect } from "react"
import { Cat2D } from "./components/Cat2D"
import { DepthRail } from "./components/DepthRail"
import { ArrowDown } from "./components/Glyphs"
import {
  about,
} from "./content"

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
      </main>
    </div>
  )
}
