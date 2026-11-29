import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Comparison, Finding, Redraw } from '../lib/api'
import { markRedraw } from '../lib/highlight'
import { useSvg } from '../lib/svg'

type View = 'finding' | 'drawing' | 'changes' | 'xray'

interface Props {
  imageUrl: string
  redraw: Redraw | null
  findings: Finding[]
  error: string | null
  onRetry: () => void
  changes: Comparison | null
}

const LABEL: Record<View, string> = { finding: 'Finding', drawing: 'Drawing', changes: 'Changes', xray: 'X-ray' }

/**
 * The patient's own X-ray is always the base. F13's redraw lies exactly over it (same frame), so its named
 * shapes tell us where this patient's lungs are. From those shapes we draw the finding onto the real X-ray.
 */
export function Stage({ imageUrl, redraw, findings, error, onRetry, changes }: Props) {
  const [ratio, setRatio] = useState(4 / 3)
  const [chosen, setChosen] = useState<View>('finding')
  const [elapsed, setElapsed] = useState(0)
  const drawing = useRef<HTMLDivElement>(null)
  const area = useRef<SVGGElement>(null)
  const lungClip = useRef<SVGClipPathElement>(null)
  const reveal = useMotionValue(0) // 0..100: how much of the finding is uncovered, from the left
  const clip = useTransform(reveal, (p) => `inset(0 ${100 - p}% 0 0)`)
  const handle = useTransform(reveal, (p) => `${p}%`)
  const handleOpacity = useTransform(reveal, (p) => (p > 0 && p < 100 ? 1 : 0))

  const located = findings.some((f) => f.side !== 'none')
  const views: View[] = [...(located ? ['finding' as const] : []), 'drawing', ...(changes ? ['changes' as const] : []), 'xray']
  const view: View = views.includes(chosen) ? chosen : 'xray' // until the finding is known, show the X-ray itself
  const viewBox = redraw?.svg.match(/viewBox="([^"]+)"/)?.[1] ?? `0 0 ${redraw?.width ?? 1} ${redraw?.height ?? 1}`

  // While F13 works: count the seconds, so the wait reads as work, not as a hang.
  useEffect(() => {
    if (redraw || error) return
    const start = Date.now()
    const t = setInterval(() => setElapsed(Math.round((Date.now() - start) / 1000)), 500)
    return () => clearInterval(t)
  }, [redraw, error])

  useEffect(() => { if (redraw) setRatio(redraw.width / redraw.height) }, [redraw])

  // The reveal: a line sweeps across the X-ray and leaves the finding drawn on it.
  useEffect(() => {
    if (!redraw || !located) return
    reveal.set(0)
    const a = animate(reveal, 100, { duration: 1.6, ease: [0.65, 0, 0.35, 1], delay: 0.3 })
    return () => a.stop()
  }, [redraw, located, reveal])

  useSvg(drawing, redraw?.svg)

  // Find the finding's shapes on the redraw, then copy them onto the overlay; copy the lungs into the clip.
  useLayoutEffect(() => {
    const root = drawing.current
    if (!redraw || !root) return
    markRedraw(root, findings)
    area.current?.replaceChildren(...[...root.querySelectorAll('.is-finding path')].map(plain))
    lungClip.current?.replaceChildren(...[...root.querySelectorAll('[data-part="lung"] path')].map(plain))
  }, [redraw, findings, changes])

  // A new comparison opens the Changes view.
  useEffect(() => { if (changes) setChosen('changes') }, [changes])

  return (
    <div>
      <div
        className="relative mx-auto overflow-hidden rounded-2xl bg-stage select-none"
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
              F13 is mapping your X-ray · {elapsed}s
            </div>
          </>
        )}

        {error && (
          <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-4 rounded-xl bg-black/70 px-4 py-3 text-sm text-white backdrop-blur">
            <span>F13 could not map this X-ray right now. The explanation still works.</span>
            <button type="button" onClick={onRetry} className="shrink-0 rounded-full bg-white px-3.5 py-1.5 font-medium text-ink">
              Try again
            </button>
          </div>
        )}

        {redraw && (
          <>
            {/* F13's redraw: shown in the Drawing view, always present so we can measure the anatomy. */}
            <div
              ref={drawing}
              aria-hidden={view !== 'drawing'}
              className={`drawing absolute inset-0 bg-plate transition-opacity duration-500 ${view === 'drawing' ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
            />

            {/* The finding on the real X-ray: its lung shapes merged into one area with a clear edge. */}
            <motion.svg
              viewBox={viewBox}
              preserveAspectRatio="none"
              className={`pointer-events-none absolute inset-0 size-full transition-opacity duration-500 ${view === 'finding' ? 'opacity-100' : 'opacity-0'}`}
              style={{ clipPath: clip }}
            >
              <defs>
                <filter id="finding-area" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
                  {/* Close the gaps between the rib-separated shapes, soften the edge, then fill + outline. */}
                  <feMorphology in="SourceAlpha" operator="dilate" radius="22" result="grown" />
                  <feMorphology in="grown" operator="erode" radius="22" result="closed" />
                  <feGaussianBlur in="closed" stdDeviation="2" result="shape" />
                  <feComponentTransfer in="shape" result="fill"><feFuncA type="linear" slope="0.4" /></feComponentTransfer>
                  <feMorphology in="shape" operator="dilate" radius="5" result="outer" />
                  <feComposite in="outer" in2="shape" operator="out" result="edge" />
                  <feMerge result="mask"><feMergeNode in="fill" /><feMergeNode in="edge" /></feMerge>
                  <feFlood floodColor="#f4703f" result="color" />
                  <feComposite in="color" in2="mask" operator="in" />
                </filter>
              </defs>
              <g ref={area} filter="url(#finding-area)" fill="#000" className="[animation:finding-pulse_2.4s_ease-in-out_infinite]" />
            </motion.svg>

            {/* Measured changes between the two X-rays, on the real X-ray, kept inside the lungs. */}
            {changes && (
              <svg
                viewBox={`0 0 ${changes.width} ${changes.height}`}
                preserveAspectRatio="none"
                className={`pointer-events-none absolute inset-0 size-full transition-opacity duration-500 ${view === 'changes' ? 'opacity-100' : 'opacity-0'}`}
              >
                <defs>
                  <clipPath id="lung-clip" ref={lungClip} transform={lungTransform(viewBox, changes)} />
                </defs>
                <g clipPath="url(#lung-clip)">
                  {changes.layers.filter((l) => l.level >= (l.direction === 'denser' ? 3 : 2)).map((l, i) => (
                    <path key={i} d={l.d} fillRule="evenodd" fill={l.direction === 'clearer' ? '#14b8a6' : '#f4703f'} fillOpacity={0.4 + 0.2 * (l.level - 2)} />
                  ))}
                </g>
              </svg>
            )}

            <motion.div
              className="pointer-events-none absolute inset-y-0 w-px bg-white/90 shadow-[0_0_12px_rgba(255,255,255,0.8)]"
              style={{ left: handle, opacity: handleOpacity }}
            />
          </>
        )}
      </div>

      {redraw && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-line bg-card p-1 text-sm font-medium">
            {views.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setChosen(v)}
                className={`rounded-full px-4 py-1.5 transition-colors ${view === v ? 'bg-ink text-paper' : 'text-muted hover:text-ink'}`}
              >
                {LABEL[v]}
              </button>
            ))}
          </div>
          <Legend view={view} findings={findings} />
        </div>
      )}
    </div>
  )
}

function Legend({ view, findings }: { view: View; findings: Finding[] }) {
  if (view === 'changes') {
    return (
      <div className="flex items-center gap-4 text-sm text-muted">
        <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-[#14b8a6]" />Clearer than before</span>
        <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-accent" />Denser than before</span>
      </div>
    )
  }
  if (view === 'drawing') return <div className="text-sm text-muted">Your X-ray, redrawn by F13</div>
  const finding = findings.find((f) => f.side !== 'none')
  if (view !== 'finding' || !finding) return null
  return (
    <div className="flex items-center gap-2 text-sm text-muted">
      <span className="size-2.5 rounded-full bg-accent" />
      {finding.title} · approximate area
    </div>
  )
}

/** A copy of a shape with only its geometry: colour and opacity come from where it is used. */
function plain(path: Element) {
  const copy = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  copy.setAttribute('d', path.getAttribute('d') ?? '')
  return copy
}

/** The comparison is measured in image pixels; the lung shapes come in the redraw's viewBox. */
function lungTransform(viewBox: string, changes: Comparison) {
  const [, , w, h] = viewBox.split(/\s+/).map(Number)
  return w && h ? `scale(${changes.width / w} ${changes.height / h})` : undefined
}
