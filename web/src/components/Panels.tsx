import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ACCEPT, nb, toImage, type Comparison, type Finding, type Redraw } from '../lib/api'
import type { Anatomy } from '../lib/anatomy'
import { ChangesOverlay, FindingOverlay, Scanning } from './Overlays'
import { card, type Kind } from '../lib/parts'
import { TiltDrawing, type Pick } from './TiltDrawing'

/** A film-shaped frame. All panels share the current X‑Ray's proportions, so the three line up. */
function Frame({ ratio, children, bare = false }: { ratio: number; children: ReactNode; bare?: boolean }) {
  // Bare: no film behind it, for F13's drawing floating on the page.
  return <div className={`relative select-none ${bare ? '' : 'overflow-hidden rounded-2xl bg-stage'}`} style={{ aspectRatio: ratio }}>{children}</div>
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
  onEarlier: (image: Blob) => void
  anatomy: Anatomy | null
  findings: Finding[] | null
  redraw: Redraw | null
  changes: Comparison | null
  redrawError: string | null
  onRetry: () => void
}

/** Before, after, and what changed between them (or, without an earlier X‑Ray, the finding on today's). */
export function ThreeUp({ ratio, imageUrl, earlierUrl, comparing, compareError, onEarlier, anatomy, findings, redraw, changes, redrawError, onRetry }: ThreeUpProps) {
  const finding = findings?.find((f) => f.side !== 'none')
  const area = anatomy && finding ? anatomy.finding : null
  // Draw a direction only where it measured as a real change in a lung; specks at the edges are exposure or breathing.
  const changed = anatomy?.changed ?? []
  const shown = changed.length ? [...new Set(changed.map((c) => c.direction))] : []

  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-8 sm:overflow-visible sm:px-0 sm:pb-0">
      <figure className="w-[78%] shrink-0 snap-center sm:w-auto">
        {earlierUrl ? (
          <Frame ratio={ratio}>
            <Film src={earlierUrl} alt="Your earlier X‑Ray" />
            {comparing && <Scanning />}
          </Frame>
        ) : (
          <Drop ratio={ratio} error={compareError} onFile={onEarlier} />
        )}
        <Caption title="Before" />
      </figure>

      <figure className="w-[78%] shrink-0 snap-center sm:w-auto">
        <Frame ratio={ratio}><Film src={imageUrl} alt="Your X‑Ray" /></Frame>
        <Caption title="After" />
      </figure>

      <figure className="w-[78%] shrink-0 snap-center sm:w-auto">
        <Frame ratio={ratio}>
          {changes ? (
            <>
              <Film src={redraw?.image ?? imageUrl} alt="Your X‑Ray with the changes marked" />
              {anatomy && <Reveal><ChangesOverlay viewBox={anatomy.viewBox} lungs={anatomy.lungs} changes={changes} shown={shown} /></Reveal>}
            </>
          ) : (
            <>
              <Film src={imageUrl} alt="Your X‑Ray with the finding marked" />
              {area && anatomy && <Reveal><FindingOverlay viewBox={anatomy.viewBox} paths={area} /></Reveal>}
            </>
          )}
          {!anatomy && !redrawError && <Scanning label="F13 is mapping your X‑Ray" />}
          {redrawError && <Failed onRetry={onRetry} />}
        </Frame>
        <Caption title="Findings" />
      </figure>
    </div>
  )
}

/** A line sweeps across the X‑Ray and leaves the finding drawn behind it. */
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
      <span>F13 could not map this X‑Ray.</span>
      <button type="button" onClick={onRetry} className="shrink-0 rounded-full bg-white px-3 py-1 font-medium text-ink">Try again</button>
    </div>
  )
}

/** The empty Before slot: drop an earlier X‑Ray of the same chest to see what changed. */
function Drop({ ratio, error, onFile }: { ratio: number; error: string | null; onFile: (image: Blob) => void }) {
  const [dragging, setDragging] = useState(false)
  const [reading, setReading] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  async function pick(f: File | undefined) {
    if (!f || reading) return
    setReading(true); setFileError(null)
    try { onFile(await toImage(f)) } catch (e) { setFileError((e as Error).message) } finally { setReading(false) }
  }
  const note = reading ? 'Reading your file…' : fileError ?? error
  return (
    <>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]) }}
        style={{ aspectRatio: ratio }}
        className={`group flex w-full flex-col items-center justify-center overflow-hidden rounded-2xl px-4 text-center border-2 border-dashed transition-colors duration-200 ${
          dragging ? 'border-accent bg-accent-soft' : 'border-ink/25 hover:border-ink/45'
        }`}
      >
        <span className="grid size-11 place-items-center rounded-full bg-plate text-muted transition-colors group-hover:text-ink">
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M10 4v12M4 10h12" /></svg>
        </span>
        <span className="mt-3 text-[15px] font-medium">Add an earlier X‑Ray</span>
        <span className={`mt-0.5 text-sm text-balance ${note && !reading ? 'text-accent' : 'text-muted'}`}>{note ?? 'to see what changed'}</span>
      </button>
      <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
    </>
  )
}

interface BigPanelProps {
  ratio: number
  imageUrl: string
  redraw: Redraw | null
  findings: Finding[]
  error: string | null
  onRetry: () => void
}

const SIZERS: Kind[] = ['lung', 'heart', 'spine', 'rib', 'cartilage', 'collarbone', 'shoulder-blade', 'arm', 'breastbone', 'diaphragm']

function PartCard({ title, text }: { title: string; text: string }) {
  return (
    <>
      <p className="text-[19px] font-semibold tracking-[-0.01em]">{nb(title)}</p>
      <p className="mt-2 leading-relaxed text-balance text-muted">{nb(text)}</p>
    </>
  )
}

/** One large image: F13's drawing of this chest, in layers that tilt with the pointer. Tap a part to
 *  see what it is. */
export function BigPanel({ ratio, imageUrl, redraw, findings, error, onRetry }: BigPanelProps) {
  const [pick, setPick] = useState<Pick | null>(null)
  useEffect(() => setPick(null), [redraw])
  const finding = findings.find((f) => f.side !== 'none') ?? findings[0]
  const info = !pick ? null : pick.kind === 'finding'
    ? { title: finding?.title ?? 'The finding', text: finding?.plain ?? '' }
    : card(pick.kind, pick.side, pick.name)

  return (
    // A little wider than one of the three images above.
    <div className="mx-auto w-full sm:w-[calc((100%-4rem)/3*1.5625)]">
      <Frame ratio={ratio} bare={!!redraw}>
        {redraw ? (
          <TiltDrawing svg={redraw.svg} findings={findings} picked={pick?.group ?? null} onPick={setPick} className="absolute inset-0" />
        ) : (
          <>
            <Film src={imageUrl} alt="Your X‑Ray" />
            {error ? <Failed onRetry={onRetry} /> : <Scanning label="F13 is redrawing your X‑Ray" />}
          </>
        )}
      </Frame>
      {redraw && (
        // Every card is laid out invisibly in the same cell, so the space is always as tall as the longest one and
        // the page below never moves when a part is tapped.
        <div className="mx-auto mt-8 grid max-w-md text-center">
          {[...SIZERS.map((k) => card(k, 'right', '')), { title: finding?.title ?? '', text: finding?.plain ?? '' }].map((c, i) => (
            <div key={i} aria-hidden className="invisible [grid-area:1/1]"><PartCard {...c} /></div>
          ))}
          <div className="[grid-area:1/1]" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              {info ? (
                <motion.div key={pick!.group} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }}>
                  <PartCard {...info} />
                </motion.div>
              ) : (
                <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="text-muted">
                  Tap any part of the drawing to see what it is.
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  )
}
