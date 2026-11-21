export const starPath =
  "M50 0C50.9 33.7 66.3 49.1 100 50C66.3 50.9 50.9 66.3 50 100C49.1 66.3 33.7 50.9 0 50C33.7 49.1 49.1 33.7 50 0Z"

export function Star({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" className={className}>
      <path d={starPath} fill="currentColor" />
    </svg>
  )
}

export function ArrowDown({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 128" aria-hidden="true" focusable="false" className={className}>
      <path d="M4 34 24 64 44 34Z" fill="currentColor" />
      <path d="M4 70 24 100 44 70Z" fill="currentColor" opacity=".55" />
    </svg>
  )
}

export function ArrowUpRight({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
    </svg>
  )
}
