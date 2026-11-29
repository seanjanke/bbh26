import { Logo } from '../Logo'
import { ExampleFilm, PARTNERS, UploadIcon, useUpload, type HomeProps } from './shared'

/** Where the labels point on the example, in % of the film. Patient right is image left. */
const PINS = [
  { x: 30, y: 15, label: 'Collarbone', side: 'right' },
  { x: 50, y: 34, label: 'Spine', side: 'right' },
  { x: 71, y: 44, label: 'Left lung', side: 'left' },
  { x: 24, y: 68, label: 'Cloudy patch', side: 'right', finding: true },
] as const

/** v4 · Annotated: a split screen, words on the left, the X‑Ray on the right labelled like a page in an anatomy book. */
export function HomeV4({ onSubmit, onExample }: HomeProps) {
  const up = useUpload(onSubmit)
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 sm:px-12 lg:px-16">
        <header className="flex h-16 items-center"><Logo /></header>
        <main className="flex flex-1 flex-col justify-center py-12 lg:py-16">
          <p className="text-sm font-semibold tracking-[0.08em] text-accent uppercase">Your X‑Ray, explained</p>
          <h1 className="mt-4 max-w-xl text-[46px] leading-[1.02] font-semibold tracking-[-0.045em] text-balance sm:text-[68px]">
            See what your doctor sees
          </h1>
          <p className="mt-6 max-w-md text-[18px] leading-relaxed text-balance text-muted">
            Every part of your X‑Ray, named and explained in plain words. The finding, marked right where it is.
          </p>

          <button
            type="button"
            onClick={up.open}
            {...up.dropZone}
            className={`group mt-10 flex max-w-md items-center gap-4 rounded-2xl border-2 border-dashed px-5 py-5 text-left transition-colors ${
              up.dragging ? 'border-accent bg-accent-soft' : 'border-ink/20 hover:border-ink/40'
            }`}
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ink text-white transition-colors group-hover:bg-accent"><UploadIcon /></span>
            <span>
              <span className="block font-semibold">Drop your X‑Ray here</span>
              <span className={`block text-sm ${up.error ? 'text-accent' : 'text-muted'}`}>{up.note ?? 'PNG, JPEG or DICOM from the hospital'}</span>
            </span>
          </button>
          {up.fileInput}
          <button type="button" onClick={onExample} className="mt-5 self-start font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
            Try an example
          </button>
        </main>
        <footer className="hidden pb-8 text-sm text-faint lg:block">Built with {PARTNERS.join(' · ')} · Not a medical device</footer>
      </div>

      <button
        type="button"
        onClick={onExample}
        aria-label="Open the example"
        className="group relative flex items-center justify-center overflow-hidden bg-[#0b0e13] px-6 py-16 sm:px-12 lg:min-h-dvh"
      >
        <div className="relative w-full max-w-xl">
          <ExampleFilm rounded="rounded-2xl" className="opacity-95 transition-opacity group-hover:opacity-100" />
          {PINS.map((p) => (
            <span key={p.label} className="absolute" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
              <span className={`absolute -top-1.5 -left-1.5 size-3 rounded-full ring-4 ${'finding' in p ? 'bg-accent ring-accent/30' : 'bg-white ring-white/20'}`} />
              <span
                className={`absolute top-1/2 h-px w-8 -translate-y-1/2 sm:w-12 ${'finding' in p ? 'bg-accent' : 'bg-white/60'} ${p.side === 'left' ? 'right-1.5' : 'left-1.5'}`}
              />
              <span
                className={`absolute top-1/2 -translate-y-1/2 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap sm:text-sm ${
                  'finding' in p ? 'bg-accent text-white' : 'bg-white text-ink'
                } ${p.side === 'left' ? 'right-10 sm:right-14' : 'left-10 sm:left-14'}`}
              >
                {p.label}
              </span>
            </span>
          ))}
        </div>
        <span className="absolute bottom-6 text-sm text-white/45 transition-colors group-hover:text-white/80">Open this example →</span>
      </button>
    </div>
  )
}
