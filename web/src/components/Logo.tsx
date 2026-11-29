/** Xplain's mark: two curved strokes, like a pair of ribs, that cross into an X. */
export function Mark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" strokeWidth="9" strokeLinecap="round" aria-hidden>
      <path d="M18 10Q44 32 18 54" stroke="currentColor" />
      <path d="M46 10Q20 32 46 54" className="stroke-accent" />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-[19px] font-semibold tracking-[-0.03em]">
      <Mark className="size-6" />
      Xplain
    </span>
  )
}
