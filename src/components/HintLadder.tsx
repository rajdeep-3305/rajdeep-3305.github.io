import { useState } from "react"
import { hintProblem } from "../content"

export function HintLadder() {
  const [revealed, setRevealed] = useState(0)
  const done = revealed === hintProblem.hints.length
  const next = done ? null : hintProblem.hints[revealed]

  const advance = () => {
    if (done) setRevealed(0)
    else setRevealed((value) => value + 1)
  }

  const announcement = done
    ? "All three hints revealed. No code."
    : revealed === 0
      ? "No hints revealed."
      : `${hintProblem.hints[revealed - 1].level} revealed.`

  return (
    <div className="ladder">
      <div className="ladder-head">
        <span>hint ladder / example</span>
        <span>
          {revealed} of {hintProblem.hints.length}
        </span>
      </div>

      <div className="ladder-problem">
        <span className="mono-label">Problem</span>
        <p>{hintProblem.prompt}</p>
      </div>

      {revealed === 0 ? (
        <p className="ladder-empty">No hints yet. Start with the concept.</p>
      ) : (
        <ol className="ladder-list">
          {hintProblem.hints.slice(0, revealed).map((hint, index) => (
            <li key={hint.level} className="ladder-item" data-current={index === revealed - 1}>
              <span className="ladder-level">{hint.level}</span>
              <p>{hint.body}</p>
            </li>
          ))}
        </ol>
      )}

      <div className="ladder-foot">
        <button type="button" className="ladder-action" onClick={advance}>
          {done ? "Start over" : `Reveal ${next?.level.toLowerCase()}`}
        </button>
        <span className="ladder-note">{done ? "All three, no code." : "One rung at a time."}</span>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  )
}
