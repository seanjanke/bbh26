import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Comparison, Finding, Redraw } from '../lib/api'
import type { Anatomy } from '../lib/anatomy'
import { ChangesOverlay, FindingOverlay, Scanning } from './Overlays'
import { TiltDrawing } from './TiltDrawing'

const IMAGES = ['image/png', 'image/jpeg', 'image/webp']

/** A film-shaped frame. All panels share the current X-Ray's proportions, so the three line up. */
function Frame({ ratio, children, className = '' }: { ratio: number; children: ReactNode; className?: string }) {
  return <div className={`relative overflow-hidden rounded-2xl bg-stage select-none ${className}`} style={{ aspectRatio: ratio }}>{children}</div>
}

function Caption({ title }: { title: string }) {
  return <figcaption className="mt-4 text-center font-semibold">{title}</figcaption>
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

/** Before, after, and the finding on today's X-Ray. */
export function ThreeUp({ ratio, imageUrl, earlierUrl, comparing, compareError, onEarlier, anatomy, findings, redrawError, onRetry }: ThreeUpProps) {
  const finding = findings?.find((f) => f.side !== 'none')
  const area = anatomy && finding ? anatomy.finding : null

  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-8 sm:overflow-visible sm:px-0 sm:pb-0">
      <figure className="w-[78%] shrink-0 snap-center sm:w-auto">
        {earlierUrl ? (
          <Frame ratio={ratio}>
            <Film src={earlierUrl} alt="Your earlier X-Ray" />
            {comparing && <Scanning />}
          </Frame>
        ) : (
          <Drop ratio={ratio} error={compareError} onFile={onEarlier} />
        )}
        <Caption title="Before" />
      </figure>

      <figure className="w-[78%] shrink-0 snap-center sm:w-auto">
        <Frame ratio={ratio}><Film src={imageUrl} alt="Your X-Ray" /></Frame>
        <Caption title="After" />
      </figure>

      <figure className="w-[78%] shrink-0 snap-center sm:w-auto">
        <Frame ratio={ratio}>
          <Film src={imageUrl} alt="Your X-Ray with the finding marked" />
          {area && anatomy && <Reveal><FindingOverlay viewBox={anatomy.viewBox} paths={area} /></Reveal>}
          {!anatomy && !redrawError && <Scanning label="F13 is mapping your X-Ray" />}
          {redrawError && <Failed onRetry={onRetry} />}
        </Frame>
        <Caption title="Findings" />
      </figure>
    </div>
  )
}

/** A line sweeps across the X-Ray and leaves the finding drawn behind it. */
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
      <span>F13 could not map this X-Ray.</span>
      <button type="button" onClick={onRetry} className="shrink-0 rounded-full bg-white px-3 py-1 font-medium text-ink">Try again</button>
    </div>
  )
}

/** The empty Before slot: drop an earlier X-Ray of the same chest to see what changed. */
function Drop({ ratio, error, onFile }: { ratio: number; error: string | null; onFile: (file: File) => void }) {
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
        className={`group flex w-full flex-col items-center justify-center overflow-hidden rounded-2xl px-4 text-center transition-[background-color,box-shadow] duration-200 ${
          dragging ? 'bg-accent-soft ring-2 ring-accent' : 'bg-plate hover:bg-dim/40'
        }`}
      >
        <span className="grid size-11 place-items-center rounded-full bg-card text-muted shadow-[0_1px_3px_rgb(0_0_0/0.08)] transition-colors group-hover:text-ink">
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M10 4v12M4 10h12" /></svg>
        </span>
        <span className="mt-3 text-[15px] font-medium">Add an earlier X-Ray</span>
        <span className={`mt-0.5 text-sm text-balance ${error ? 'text-accent' : 'text-muted'}`}>{error ?? 'to see what changed'}</span>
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

/** One large image: F13's drawing of this chest, or what changed since the earlier X-Ray. */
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

      {/* A little wider than one of the three images above. */}
      <div className="mx-auto w-[78%] sm:w-[calc((100%-4rem)/3*1.25)]">
        <Frame ratio={ratio}>
          {view === 'drawing' ? (
            redraw ? <TiltDrawing svg={redraw.svg} findings={findings} className="absolute inset-0" /> : (
              <>
                <Film src={imageUrl} alt="Your X-Ray" />
                {error ? <Failed onRetry={onRetry} /> : <Scanning label="F13 is redrawing your X-Ray" />}
              </>
            )
          ) : (
            <>
              <Film src={redraw?.image ?? imageUrl} alt="Your X-Ray with the changes marked" />
              {anatomy && changes && <ChangesOverlay viewBox={anatomy.viewBox} lungs={anatomy.lungs} changes={changes} shown={shown} />}
            </>
          )}
        </Frame>
      </div>
    </div>
  )
}
