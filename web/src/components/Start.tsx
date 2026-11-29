import { useRef, useState, type DragEvent } from 'react'
import { ACCEPT, toImage } from '../lib/api'
import { Logo } from './Logo'

interface Props {
  onSubmit: (image: Blob) => void
  onExample: () => void
}

const TITLE = 'See what your doctor sees'
const SLOGAN = 'Xplain redraws your X‑Ray part by part, marks what matters, and explains it in plain words.'

/**
 * The start page: a blue gradient card. Phones get two buttons, desktop a drop field with "Try an example" below.
 * Images go straight on; DICOM is converted first.
 */
export function Start({ onSubmit, onExample }: Props) {
  const [dragging, setDragging] = useState(false)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const open = () => input.current?.click()
  const note = reading ? 'Reading your file…' : error

  async function pick(f: File | undefined) {
    if (!f || reading) return
    setReading(true); setError(null)
    try { onSubmit(await toImage(f)) } catch (e) { setError((e as Error).message) } finally { setReading(false) }
  }
  const drop = {
    onDragOver: (e: DragEvent) => { e.preventDefault(); setDragging(true) },
    onDragLeave: () => setDragging(false),
    onDrop: (e: DragEvent) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]) },
  }

  return (
    <div className="p-3">
      <div className="relative flex min-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden rounded-[32px] bg-[linear-gradient(180deg,#e6f6ff_0%,#d2efff_30%,#9ad8ff_62%,#4fb4fb_84%,#2a8ff0_100%)]">
        <Glow />
        <header className="relative flex h-16 items-center justify-center"><Logo /></header>

        <main className="relative flex flex-1 flex-col items-center justify-center px-6 pb-24 text-center sm:pb-28">
          <h1 className="max-w-3xl text-[44px] leading-[1.02] font-semibold tracking-[-0.045em] text-balance sm:text-[70px]">{TITLE}</h1>
          <p className="mt-3.5 max-w-xl text-[18px] sm:mt-5 leading-relaxed text-balance text-ink/70 sm:text-[19px]">{SLOGAN}</p>

          {/* Phone */}
          <div className="mt-7 flex w-full max-w-xs flex-col gap-2.5 sm:hidden">
            <button type="button" onClick={open} className="flex h-13 items-center justify-center gap-2.5 rounded-full bg-ink px-6 font-semibold text-white active:scale-[0.99]">
              <UploadIcon /> Upload your X‑Ray
            </button>
            <button type="button" onClick={onExample} className="flex h-13 items-center justify-center rounded-full bg-white/70 px-6 font-semibold text-ink ring-1 ring-white backdrop-blur-md active:scale-[0.99]">
              Try an example
            </button>
            {note && <p className={`mt-1 text-sm ${error ? 'text-ink' : 'text-ink/60'}`}>{note}</p>}
          </div>

          {/* Desktop */}
          <div className="hidden w-full max-w-xl flex-col items-center sm:flex">
            <button
              type="button"
              aria-label="Choose your X‑Ray"
              onClick={open}
              {...drop}
              className="group mt-12 w-full rounded-[30px] bg-white p-2 shadow-[0_24px_60px_-24px_rgb(16_86_180/0.55)] transition-transform duration-200 hover:-translate-y-0.5"
            >
              <span
                className={`flex flex-col items-center rounded-[22px] border-2 border-dashed px-6 py-11 transition-colors duration-200 ${
                  dragging ? 'border-accent bg-accent-soft' : 'border-accent/35 group-hover:border-accent/70 group-hover:bg-accent-soft/40'
                }`}
              >
                <span className="grid size-12 place-items-center rounded-full bg-ink text-white transition-colors group-hover:bg-accent"><UploadIcon /></span>
                <span className="mt-3 font-semibold">Drop your X‑Ray here</span>
                <span className="mt-0.5 text-sm text-muted">{note ?? 'PNG, JPEG or DICOM from the hospital'}</span>
              </span>
            </button>
            <button type="button" onClick={onExample} className="mt-5 flex h-11 items-center rounded-full bg-white px-6 font-semibold text-ink shadow-[0_12px_30px_-14px_rgb(16_86_180/0.6)] transition-transform hover:-translate-y-0.5">
              Try an example
            </button>
          </div>
          <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
        </main>
      </div>
    </div>
  )
}

/** The light in the card: a deeper blue rising from the bottom, white sheen at the lower corners, a fine dot grid. */
function Glow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute inset-x-0 bottom-0 h-3/5 bg-[radial-gradient(75%_80%_at_50%_100%,#1a74e0_0%,transparent_100%)] opacity-90" />
      <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.45)_1.2px,transparent_1.5px)] [background-size:16px_16px] [mask-image:linear-gradient(to_bottom,transparent_35%,black_80%)]" />
      <div className="absolute -bottom-[9%] -left-[34%] h-[20%] w-[70%] rotate-[28deg] rounded-[50%] bg-white/90 blur-2xl sm:-bottom-[12%] sm:-left-[14%] sm:h-[30%] sm:w-[40%] sm:rotate-[18deg] sm:blur-3xl" />
      <div className="absolute -right-[34%] -bottom-[9%] h-[20%] w-[70%] -rotate-[28deg] rounded-[50%] bg-white/90 blur-2xl sm:-right-[14%] sm:-bottom-[12%] sm:h-[30%] sm:w-[40%] sm:-rotate-[18deg] sm:blur-3xl" />
    </div>
  )
}

function UploadIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10 13V3.5M6 7.5l4-4 4 4M3.5 13v2a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-2" />
    </svg>
  )
}
