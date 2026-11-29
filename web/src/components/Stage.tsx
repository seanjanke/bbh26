import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Comparison, Finding, Redraw } from '../lib/api'
import { markRedraw } from '../lib/highlight'
import { useSvg } from '../lib/svg'

type View = 'drawing' | 'changes' | 'compare' | 'xray'

interface Props {
  imageUrl: string
  redraw: Redraw | null
  findings: Finding[]
  error: string | null
  onRetry: () => void
  changes: Comparison | null
}

export function Stage({ imageUrl, redraw, findings, error, onRetry, changes }: Props) {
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

  useSvg(drawing, redraw?.svg)

  useLayoutEffect(() => {
    if (redraw && drawing.current) markRedraw(drawing.current, findings)
  }, [redraw, findings])

  // A new comparison opens the Changes view.
  useEffect(() => {
    if (changes && redraw) choose('changes')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [changes, redraw])

  // Clip the measured changes to the shapes F13 named "lung" in this patient's redraw.
  useLayoutEffect(() => {
    const root = drawing.current
    const clip = root?.parentElement?.querySelector('#lung-clip')
    if (!root || !clip) return
    clip.replaceChildren(...[...root.querySelectorAll('[data-part="lung"] path')].map((p) => p.cloneNode(true)))
  }, [redraw, changes])

  function choose(v: View) {
    setView(v)
    animate(reveal, v === 'xray' ? 0 : v === 'compare' ? 50 : 100, { duration: 0.6, ease: [0.65, 0, 0.35, 1] })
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
        className={`relative mx-auto overflow-hidden rounded-2xl bg-stage select-none ${view === 'compare' ? 'cursor-ew-resize' : ''}`}
        style={{ aspectRatio: ratio, width: `min(100%, calc((100vh - 300px) * ${ratio}))` }}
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
              className={`drawing absolute inset-0 bg-plate ${view === 'changes' ? 'quiet' : ''}`}
              style={{ clipPath: clip }}
            />
            {changes && (
              <motion.svg
                viewBox={`0 0 ${changes.width} ${changes.height}`}
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 size-full transition-opacity duration-500"
                style={{ clipPath: clip, opacity: view === 'changes' ? 1 : 0 }}
              >
                <defs><clipPath id="lung-clip" /></defs>
                <g clipPath="url(#lung-clip)">
                  {changes.layers.filter((l) => l.level >= (l.direction === 'denser' ? 3 : 2)).map((l, i) => (
                    <path key={i} d={l.d} fillRule="evenodd" fill={l.direction === 'clearer' ? '#14b8a6' : '#f2643a'} fillOpacity={0.45 + 0.2 * (l.level - 2)} />
                  ))}
                </g>
              </motion.svg>
            )}
            <motion.div className="pointer-events-none absolute inset-y-0 w-px bg-white/90 shadow-[0_0_12px_rgba(255,255,255,0.8)]" style={{ left: handle }} />
          </>
        )}
      </div>

      {redraw && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-line bg-card p-1 text-sm font-medium">
            {((changes ? ['drawing', 'changes', 'compare', 'xray'] : ['drawing', 'compare', 'xray']) as View[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => choose(v)}
                className={`rounded-full px-4 py-1.5 transition-colors ${view === v ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
              >
                {{ drawing: 'Drawing', changes: 'Changes', compare: 'Side by side', xray: 'X-ray' }[v]}
              </button>
            ))}
          </div>
          {view === 'changes' ? (
            <div className="flex items-center gap-4 text-sm text-muted">
              <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-[#14b8a6]" />Clearer than before</span>
              <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-accent" />Denser than before</span>
            </div>
          ) : finding && (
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
