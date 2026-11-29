import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Finding, Redraw } from '../lib/api'
import { markRedraw } from '../lib/highlight'

type View = 'drawing' | 'compare' | 'xray'

interface Props {
  imageUrl: string
  redraw: Redraw | null
  findings: Finding[]
  error: string | null
  onRetry: () => void
}

export function Stage({ imageUrl, redraw, findings, error, onRetry }: Props) {
  const [ratio, setRatio] = useState(4 / 3)
  const [view, setView] = useState<View>('drawing')
  const [elapsed, setElapsed] = useState(0)
  const drawing = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const reveal = useMotionValue(0) // 0..100: how much of the drawing is visible, from the left
  const clip = useTransform(reveal, (p) => `inset(0 ${100 - p}% 0 0)`)
  const handle = useTransform(reveal, (p) => `${p}%`)

  // While F13 draws: count the seconds, so the wait reads as work, not as a hang.
  useEffect(() => {
    if (redraw || error) return
    const start = Date.now()
    const t = setInterval(() => setElapsed(Math.round((Date.now() - start) / 1000)), 500)
    return () => clearInterval(t)
  }, [redraw, error])

  // The reveal: wipe from the X-ray to the drawing, once.
  useEffect(() => {
    if (!redraw) return
    setRatio(redraw.width / redraw.height)
    reveal.set(0)
    const a = animate(reveal, 100, { duration: 1.6, ease: [0.65, 0, 0.35, 1], delay: 0.3 })
    return () => a.stop()
  }, [redraw, reveal])

  useLayoutEffect(() => {
    if (redraw && drawing.current) markRedraw(drawing.current, findings)
  }, [redraw, findings])

  function choose(v: View) {
    setView(v)
    animate(reveal, v === 'drawing' ? 100 : v === 'xray' ? 0 : 50, { duration: 0.6, ease: [0.65, 0, 0.35, 1] })
  }

  function drag(e: React.PointerEvent) {
    if (view !== 'compare' || !frame.current || e.buttons !== 1) return
    const r = frame.current.getBoundingClientRect()
    reveal.set(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)))
  }

  const finding = findings.find((f) => f.side !== 'none')

  return (
    <div>
      <div
        ref={frame}
        onPointerDown={drag}
        onPointerMove={drag}
        className={`relative w-full overflow-hidden rounded-2xl bg-stage select-none ${view === 'compare' ? 'cursor-ew-resize' : ''}`}
        style={{ aspectRatio: ratio }}
      >
        <img
          src={redraw?.image ?? imageUrl}
          alt="Your X-ray"
          draggable={false}
          onLoad={(e) => !redraw && setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
          className="absolute inset-0 size-full object-fill"
        />

        {!redraw && !error && (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[10%] bg-gradient-to-b from-transparent via-accent/25 to-transparent [animation:scan_2.4s_linear_infinite]" />
            <div className="absolute bottom-4 left-4 rounded-full bg-black/60 px-3.5 py-1.5 text-sm text-white backdrop-blur">
              Redrawing your X-ray with F13 · {elapsed}s
            </div>
          </>
        )}

        {error && (
          <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-4 rounded-xl bg-black/70 px-4 py-3 text-sm text-white backdrop-blur">
            <span>F13 could not draw this X-ray right now. The explanation still works.</span>
            <button type="button" onClick={onRetry} className="shrink-0 rounded-full bg-white px-3.5 py-1.5 font-medium text-ink">
              Try again
            </button>
          </div>
        )}

        {redraw && (
          <>
            <motion.div
              ref={drawing}
              className="drawing absolute inset-0 bg-plate"
              style={{ clipPath: clip }}
              dangerouslySetInnerHTML={{ __html: redraw.svg }}
            />
            <motion.div className="pointer-events-none absolute inset-y-0 w-px bg-white/90 shadow-[0_0_12px_rgba(255,255,255,0.8)]" style={{ left: handle }} />
          </>
        )}
      </div>

      {redraw && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-line bg-card p-1 text-sm font-medium">
            {(['drawing', 'compare', 'xray'] as View[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => choose(v)}
                className={`rounded-full px-4 py-1.5 transition-colors ${view === v ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
              >
                {{ drawing: 'Drawing', compare: 'Compare', xray: 'X-ray' }[v]}
              </button>
            ))}
          </div>
          {finding && (
            <div className="flex items-center gap-2 text-sm text-muted">
              <span className="size-2.5 rounded-full bg-accent" />
              {finding.title} · approximate area
            </div>
          )}
        </div>
      )}
    </div>
  )
}
