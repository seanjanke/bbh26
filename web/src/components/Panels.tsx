import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Comparison, Finding, Redraw } from '../lib/api'
import type { Anatomy } from '../lib/anatomy'
import { markRedraw } from '../lib/highlight'
import { useSvg } from '../lib/svg'
import { CLEARER, ChangesOverlay, FindingOverlay, Scanning } from './Overlays'

const IMAGES = ['image/png', 'image/jpeg', 'image/webp']

/** A film-shaped frame. All panels share the current X-ray's proportions, so the three line up. */
function Frame({ ratio, children, className = '' }: { ratio: number; children: ReactNode; className?: string }) {
  return <div className={`relative overflow-hidden rounded-2xl bg-stage select-none ${className}`} style={{ aspectRatio: ratio }}>{children}</div>
}

function Caption({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-3 text-center">
      <div className="font-semibold">{title}</div>
      <div className="mt-0.5 text-sm text-muted">{children}</div>
    </div>
  )
}

function Film({ src, alt }: { src: string; alt: string }) {
  return <img src={src} alt={alt} draggable={false} className="absolute inset-0 size-full object-contain" />
}

interface ThreeUpProps {
  ratio: number
  imageUrl: string
  earlierUrl: string | null
  comparing: boolean
  compareError: string | null
  onEarlier: (file: File) => void
  anatomy: Anatomy | null
  findings: Finding[] | null
  redrawError: string | null
  onRetry: () => void
}

/** Before, after, and the finding on today's X-ray. */
export function ThreeUp({ ratio, imageUrl, earlierUrl, comparing, compareError, onEarlier, anatomy, findings, redrawError, onRetry }: ThreeUpProps) {
  const finding = findings?.find((f) => f.side !== 'none')
  const area = anatomy && finding ? anatomy.finding : null

  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0">
      <figure className="w-[78%] shrink-0 snap-center sm:w-auto">
        {earlierUrl ? (
          <Frame ratio={ratio}>
            <Film src={earlierUrl} alt="Your earlier X-ray" />
            {comparing && <Scanning />}
          </Frame>
        ) : (
          <Drop ratio={ratio} onFile={onEarlier} />
        )}
        <Caption title="Before">
          {compareError ?? (comparing ? 'Comparing the two X-rays…' : earlierUrl ? 'Your earlier X-ray' : 'Optional')}
        </Caption>
      </figure>

      <figure className="w-[78%] shrink-0 snap-center sm:w-auto">
        <Frame ratio={ratio}><Film src={imageUrl} alt="Your X-ray" /></Frame>
        <Caption title="After">Your current X-ray</Caption>
      </figure>

      <figure className="w-[78%] shrink-0 snap-center sm:w-auto">
        <Frame ratio={ratio}>
          <Film src={imageUrl} alt="Your X-ray with the finding marked" />
          {area && anatomy && <Reveal><FindingOverlay viewBox={anatomy.viewBox} paths={area} /></Reveal>}
          {!anatomy && !redrawError && <Scanning label="F13 is mapping your X-ray" />}
          {redrawError && <Failed onRetry={onRetry} />}
        </Frame>
        <Caption title="Findings">
          {finding ? `${finding.title} · approximate area` : findings ? 'Nothing to mark on the lungs' : 'Reading your report…'}
        </Caption>
      </figure>
    </div>
  )
}

/** A line sweeps across the X-ray and leaves the finding drawn behind it. */
function Reveal({ children }: { children: ReactNode }) {
  const reveal = useMotionValue(0)
  const clip = useTransform(reveal, (p) => `inset(0 ${100 - p}% 0 0)`)
  const left = useTransform(reveal, (p) => `${p}%`)
  const opacity = useTransform(reveal, (p) => (p > 0 && p < 100 ? 1 : 0))
  useEffect(() => {
    const a = animate(reveal, 100, { duration: 1.6, ease: [0.65, 0, 0.35, 1], delay: 0.3 })
    return () => a.stop()
  }, [reveal])
  return (
    <>
      <motion.div className="absolute inset-0" style={{ clipPath: clip }}>{children}</motion.div>
      <motion.div className="pointer-events-none absolute inset-y-0 w-px bg-white/90 shadow-[0_0_12px_rgba(255,255,255,0.8)]" style={{ left, opacity }} />
    </>
  )
}

function Failed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-xl bg-black/70 px-3 py-2 text-[13px] text-white backdrop-blur">
      <span>F13 could not map this X-ray.</span>
      <button type="button" onClick={onRetry} className="shrink-0 rounded-full bg-white px-3 py-1 font-medium text-ink">Try again</button>
    </div>
  )
}

/** The empty Before slot: drop an earlier X-ray of the same chest to see what changed. */
function Drop({ ratio, onFile }: { ratio: number; onFile: (file: File) => void }) {
  const [dragging, setDragging] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const pick = (f: File | undefined) => { if (f && IMAGES.includes(f.type)) onFile(f) }
  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]) }}
        style={{ aspectRatio: ratio }}
        className={`group flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 text-center transition-colors ${
          dragging ? 'border-accent bg-accent-soft' : 'border-faint/60 bg-plate/60 hover:border-faint'
        }`}
      >
        <span className="grid size-11 place-items-center rounded-full bg-card text-muted transition-colors group-hover:text-ink">
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M10 4v12M4 10h12" /></svg>
        </span>
        <span className="mt-3 max-w-[16rem] font-medium text-balance">Add an earlier X-ray to see what changed</span>
        <span className="mt-1 text-sm text-muted">Drop it here or click to choose</span>
      </button>
      <input ref={input} type="file" accept={IMAGES.join(',')} hidden onChange={(e) => pick(e.target.files?.[0])} />
    </>
  )
}

type View = 'drawing' | 'changes'

interface BigPanelProps {
  ratio: number
  imageUrl: string
  redraw: Redraw | null
  anatomy: Anatomy | null
  findings: Finding[]
  changes: Comparison | null
  error: string | null
  onRetry: () => void
}

/** One large image: F13's drawing of this chest, or what changed since the earlier X-ray. */
export function BigPanel({ ratio, imageUrl, redraw, anatomy, findings, changes, error, onRetry }: BigPanelProps) {
  const [chosen, setChosen] = useState<View>('drawing')
  const view: View = changes ? chosen : 'drawing'
  useEffect(() => { if (changes) setChosen('changes') }, [changes])

  // Draw a direction only where it measured as a real change in a lung; specks at the edges are exposure or breathing.
  const changed = anatomy?.changed ?? []
  const shown = changed.length ? [...new Set(changed.map((c) => c.direction))] : []

  return (
    <div>
      {changes && (
        <div className="mb-5 flex justify-center">
          <div className="inline-flex rounded-full border border-line bg-card p-1 text-sm font-medium" role="tablist">
            {(['drawing', 'changes'] as const).map((v) => (
              <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setChosen(v)}
                className={`rounded-full px-5 py-1.5 transition-colors ${view === v ? 'bg-ink text-paper' : 'text-muted hover:text-ink'}`}>
                {v === 'drawing' ? 'Drawing' : 'Changes'}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mx-auto" style={{ width: `min(100%, calc((100vh - 180px) * ${ratio}))` }}>
        <Frame ratio={ratio}>
          {view === 'drawing' ? (
            redraw ? <Drawing svg={redraw.svg} findings={findings} /> : (
              <>
                <Film src={imageUrl} alt="Your X-ray" />
                {error ? <Failed onRetry={onRetry} /> : <Scanning label="F13 is redrawing your X-ray" />}
              </>
            )
          ) : (
            <>
              <Film src={redraw?.image ?? imageUrl} alt="Your X-ray with the changes marked" />
              {anatomy && changes && <ChangesOverlay viewBox={anatomy.viewBox} lungs={anatomy.lungs} changes={changes} shown={shown} />}
            </>
          )}
        </Frame>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-muted">
        {view === 'drawing' ? (
          <span>Your X-ray, redrawn by F13{findings.some((f) => f.side !== 'none') && ' · the finding in orange'}</span>
        ) : shown.length ? (
          <>
            {shown.includes('denser') && <span className="flex items-center gap-2"><span className="size-2.5 rounded-full bg-accent" />Whiter (denser) than before</span>}
            {shown.includes('clearer') && <span className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: CLEARER }} />Darker (clearer) than before</span>}
          </>
        ) : (
          <span>No clear change inside your lungs since the earlier X-ray</span>
        )}
      </div>
    </div>
  )
}

/** F13's redraw itself, with the finding's lung shapes in orange. */
function Drawing({ svg, findings }: { svg: string; findings: Finding[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useSvg(ref, svg)
  useLayoutEffect(() => { if (ref.current) markRedraw(ref.current, findings) }, [svg, findings])
  return <div ref={ref} className="drawing absolute inset-0" />
}
