import type { ReactNode } from 'react'
import { Logo } from '../Logo'
import { ExampleFilm, PARTNERS, UploadIcon, useUpload, type HomeProps } from './shared'

/** v5 · Bento: everything Xplain does as a grid of cards, each one showing it rather than describing it. */
export function HomeV5({ onSubmit, onExample }: HomeProps) {
  const up = useUpload(onSubmit)
  return (
    <div className="min-h-dvh bg-[#f3f4f6]">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-center px-4"><Logo /></header>

      <main className="mx-auto max-w-6xl px-4 pt-8 pb-20 sm:pt-12">
        <div className="grid gap-3 sm:gap-4 lg:grid-cols-4 lg:grid-rows-[auto_auto_auto]">
          {/* Headline + upload */}
          <Card className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-2 lg:row-span-2">
            <div>
              <h1 className="text-[44px] leading-[1.02] font-semibold tracking-[-0.045em] text-balance sm:text-[60px]">
                See what your doctor sees
              </h1>
              <p className="mt-5 max-w-md text-[18px] leading-relaxed text-balance text-muted">
                Xplain draws what matters onto your X‑Ray and explains it in plain words.
              </p>
            </div>
            <div className="mt-10">
              <button
                type="button"
                onClick={up.open}
                {...up.dropZone}
                className={`group flex w-full items-center gap-4 rounded-2xl px-5 py-5 text-left transition-colors ${
                  up.dragging ? 'bg-accent-soft ring-2 ring-accent' : 'bg-plate hover:bg-[#ebebee]'
                }`}
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ink text-white transition-colors group-hover:bg-accent"><UploadIcon /></span>
                <span>
                  <span className="block font-semibold">Drop your X‑Ray here</span>
                  <span className={`block text-sm ${up.error ? 'text-accent' : 'text-muted'}`}>{up.note ?? 'or click to choose a file'}</span>
                </span>
              </button>
              {up.fileInput}
              <button type="button" onClick={onExample} className="mt-4 font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
                or try an example →
              </button>
            </div>
          </Card>

          {/* The example */}
          <button type="button" onClick={onExample} aria-label="Open the example" className="group relative overflow-hidden rounded-[28px] bg-stage text-left lg:col-span-2 lg:row-span-2">
            <span className="flex size-full items-center justify-center">
              <ExampleFilm rounded="rounded-none" className="w-full transition-transform duration-700 group-hover:scale-[1.02]" />
            </span>
            <span className="absolute bottom-4 left-4 rounded-full bg-white/90 px-3.5 py-1.5 text-sm font-semibold backdrop-blur">
              <span className="mr-2 inline-block size-2 rounded-full bg-accent" />Cloudy patch, right lung
            </span>
          </button>

          {/* Small cards */}
          <Card className="p-6">
            <Label>Straight from the hospital</Label>
            <div className="mt-5 flex items-center gap-3">
              <span className="grid h-14 w-11 place-items-center rounded-md border border-line bg-plate font-mono text-[10px] font-semibold text-muted">.dcm</span>
              <span className="text-faint">→</span>
              <span className="h-14 w-17 rounded-md bg-stage bg-[url(/example/xray.png)] bg-cover bg-center" />
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted">DICOM files from the portal or the hospital CD open right away.</p>
          </Card>

          <Card className="p-6">
            <Label>Tap to learn</Label>
            <div className="mt-5 rounded-xl bg-plate p-3.5">
              <p className="text-sm font-semibold">Your collarbone</p>
              <p className="mt-1 text-xs leading-snug text-muted">It runs from the breastbone to the shoulder, just above the top of the lung.</p>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted">Touch any part of your chest drawing.</p>
          </Card>

          <Card className="p-6">
            <Label>Before and after</Label>
            <div className="mt-5 flex items-center gap-2">
              <span className="h-14 flex-1 rounded-md bg-stage bg-[url(/example/earlier.png)] bg-cover bg-center" />
              <span className="text-faint">→</span>
              <span className="h-14 flex-1 rounded-md bg-stage bg-[url(/example/xray.png)] bg-cover bg-center" />
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted">Lined up first, then compared, so you see what really changed.</p>
          </Card>

          <Card className="p-6">
            <Label>Listen</Label>
            <div className="mt-5 flex h-14 items-center gap-1" aria-hidden>
              {[30, 55, 80, 45, 95, 60, 35, 70, 50, 85, 40, 65, 30, 55, 75, 45].map((h, i) => (
                <span key={i} className="w-1.5 rounded-full bg-accent [animation:bars_1.1s_ease-in-out_infinite]" style={{ height: `${h}%`, animationDelay: `${i * 0.07}s` }} />
              ))}
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted">The explanation, read aloud, sentence by sentence.</p>
          </Card>
        </div>

        <p className="mt-10 text-center text-sm text-muted">
          Built with {PARTNERS.join(' · ')} <span className="text-faint">· Not a medical device</span>
        </p>
      </main>
    </div>
  )
}

function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-[28px] bg-white ring-1 ring-black/[0.04] ${className}`}>{children}</div>
}

function Label({ children }: { children: ReactNode }) {
  return <p className="font-semibold">{children}</p>
}
