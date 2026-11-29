import { Logo } from '../Logo'
import { ExampleFilm, PARTNERS, UploadIcon, useUpload, type HomeProps } from './shared'

/** v3 · Editorial: big type on the left, black and white with blue only where it means something, the three films as a strip. */
export function HomeV3({ onSubmit, onExample }: HomeProps) {
  const up = useUpload(onSubmit)
  return (
    <div {...up.dropZone} className="min-h-dvh bg-[#fafaf9]">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Logo />
        <button type="button" onClick={onExample} className="text-[15px] font-medium text-muted transition-colors hover:text-ink">Try an example →</button>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-24">
        <section className="grid gap-10 border-b border-ink/10 pt-14 pb-16 sm:pt-24 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-16">
          <h1 className="text-[52px] leading-[0.95] font-semibold tracking-[-0.055em] text-balance sm:text-[96px]">
            See what your doctor<span className="text-accent">&nbsp;sees.</span>
          </h1>
          <div className="lg:pb-3">
            <p className="text-[19px] leading-relaxed text-balance text-muted">
              Xplain draws what matters onto your X‑Ray, tells you what it means in plain words, and shows what changed since last time.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button type="button" onClick={up.open} className="flex h-13 items-center gap-2.5 rounded-full bg-ink px-6 font-semibold text-white transition-colors hover:bg-accent">
                <UploadIcon /> Upload your X‑Ray
              </button>
              <span className={`text-sm ${up.error ? 'text-accent' : 'text-muted'}`}>{up.note ?? 'or drop it here · PNG, JPEG, DICOM'}</span>
            </div>
          </div>
        </section>

        <button type="button" onClick={onExample} aria-label="Open the example" className="group -mx-4 mt-12 flex w-[calc(100%+2rem)] snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 text-left sm:mx-0 sm:grid sm:w-full sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0">
          {[
            { label: 'Before', img: '/example/earlier.png' },
            { label: 'After', img: '/example/xray.png' },
            { label: 'Findings', img: null },
          ].map((f, i) => (
            <figure key={f.label} className="w-[78%] shrink-0 snap-center sm:w-auto">
              {f.img ? (
                <div className="relative overflow-hidden rounded-2xl bg-stage" style={{ aspectRatio: 1200 / 973 }}>
                  <img src={f.img} alt="" draggable={false} className="absolute inset-0 size-full object-contain" />
                </div>
              ) : (
                <ExampleFilm rounded="rounded-2xl" className="transition-shadow group-hover:shadow-[0_0_0_3px_#26b7ff]" />
              )}
              <figcaption className="mt-3 flex items-baseline gap-3 text-[15px]">
                <span className="font-mono text-xs text-faint">0{i + 1}</span>
                <span className="font-semibold">{f.label}</span>
              </figcaption>
            </figure>
          ))}
        </button>

        <section className="mt-24 grid gap-x-12 sm:grid-cols-2">
          {[
            ['Drawn on your image', 'F13 redraws your X‑Ray as a vector drawing with every part named, so the finding is marked on your film, not on a textbook picture.'],
            ['Straight from the hospital', 'Hospitals hand out X‑Rays as DICOM files that normal apps can’t open. Xplain reads them directly.'],
            ['Tap to learn your chest', 'Touch a lung, a rib or the spine in the 3D drawing and see what it is and what doctors look for.'],
            ['Listen instead of read', 'Gradium reads the explanation aloud, sentence by sentence. Tavily adds pages from trusted health sites.'],
          ].map(([t, d], i) => (
            <div key={t} className="grid grid-cols-[3rem_1fr] border-t border-ink/10 py-7">
              <span className="font-mono text-sm text-accent">0{i + 1}</span>
              <div>
                <h2 className="text-[19px] font-semibold tracking-[-0.01em]">{t}</h2>
                <p className="mt-2 leading-relaxed text-muted">{d}</p>
              </div>
            </div>
          ))}
        </section>

        <footer className="mt-20 flex flex-col justify-between gap-2 border-t border-ink/10 pt-6 text-sm text-muted sm:flex-row">
          <span>Built with {PARTNERS.join(', ')}</span>
          <span className="text-faint">Big Berlin Hack 2026 · Not a medical device</span>
        </footer>
      </main>
      {up.dragging && <div className="pointer-events-none fixed inset-3 z-10 rounded-[28px] border-2 border-dashed border-accent bg-accent/5" />}
      {up.fileInput}
    </div>
  )
}
