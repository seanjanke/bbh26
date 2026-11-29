import { Logo } from '../Logo'
import { ExampleFilm, PARTNERS, UploadIcon, useUpload, type HomeProps } from './shared'

/** v2 · Calm: light and soft, one big friendly upload card, then the three steps shown with the real images. */
export function HomeV2({ onSubmit, onExample }: HomeProps) {
  const up = useUpload(onSubmit)
  return (
    <div className="relative min-h-dvh overflow-hidden bg-white">
      <div aria-hidden className="pointer-events-none absolute -top-40 left-1/2 h-[640px] w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,#cdeeff,transparent)] opacity-90" />

      <header className="relative mx-auto flex h-16 max-w-6xl items-center justify-center px-4"><Logo /></header>

      <main className="relative mx-auto max-w-6xl px-4 pt-12 pb-24 sm:pt-20">
        <div className="text-center">
          <h1 className="mx-auto max-w-3xl text-[44px] leading-[1.03] font-semibold tracking-[-0.04em] text-balance sm:text-[72px]">
            See what your <span className="text-accent">doctor sees</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[18px] leading-relaxed text-balance text-muted sm:text-[20px]">
            Xplain draws what matters onto your X‑Ray and explains it in plain words, the way a good doctor would to a friend.
          </p>
        </div>

        <button
          type="button"
          onClick={up.open}
          {...up.dropZone}
          aria-label="Choose your X‑Ray"
          className={`group mx-auto mt-12 flex w-full max-w-2xl flex-col items-center gap-5 rounded-[32px] bg-white px-6 py-8 text-center shadow-[0_24px_60px_-24px_rgb(14_60_90/0.25)] ring-1 transition-all duration-200 sm:flex-row sm:text-left ${
            up.dragging ? 'ring-2 ring-accent' : 'ring-black/[0.06] hover:-translate-y-0.5 hover:shadow-[0_30px_70px_-24px_rgb(14_60_90/0.3)]'
          }`}
        >
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent"><UploadIcon className="size-6" /></span>
          <span className="flex-1">
            <span className="block text-[18px] font-semibold">Drop your X‑Ray here</span>
            <span className={`mt-0.5 block ${up.error ? 'text-accent' : 'text-muted'}`}>{up.note ?? 'PNG, JPEG, or the DICOM file from your hospital'}</span>
          </span>
          <span className="rounded-full bg-ink px-5 py-2.5 font-medium text-white transition-colors group-hover:bg-accent">Choose file</span>
        </button>
        {up.fileInput}

        <p className="mt-6 text-center text-muted">
          or{' '}
          <button type="button" onClick={onExample} className="font-medium text-ink underline decoration-accent decoration-2 underline-offset-4">try an example</button>
        </p>

        <section className="mt-28 sm:mt-36">
          <h2 className="text-center text-[28px] font-semibold tracking-[-0.03em] sm:text-[36px]">From grey picture to plain words</h2>
          <div className="mt-12 grid gap-10 sm:grid-cols-3 sm:gap-8">
            <Step n={1} title="Upload your X‑Ray" text="A photo of it, the file from your patient portal, or the DICOM from the hospital CD.">
              <img src="/example/xray.png" alt="" className="absolute inset-0 size-full object-contain" />
            </Step>
            <Step n={2} title="See it marked" text="F13 redraws your X‑Ray and Xplain marks the finding right where it is on your image.">
              <ExampleFilm rounded="rounded-none" className="absolute inset-0" />
            </Step>
            <Step n={3} title="Understand it" text="Plain words, read aloud if you like, with trusted sources and the questions you'd ask anyway.">
              <div className="absolute inset-0 flex items-center justify-center bg-plate p-5">
                <div className="w-full rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
                  <p className="flex items-center gap-2 font-semibold"><span className="size-2 rounded-full bg-accent" />Cloudy patch in the right lung</p>
                  <p className="mt-1.5 text-sm leading-snug text-muted">A wide, cloudy white area in the lower part of the right lung, often seen with pneumonia.</p>
                </div>
              </div>
            </Step>
          </div>
        </section>

        <footer className="mt-28 flex flex-col items-center gap-3 text-sm text-muted">
          <div className="flex flex-wrap justify-center gap-2">
            {PARTNERS.map((p) => <span key={p} className="rounded-full bg-plate px-3 py-1 font-medium text-ink/70">{p}</span>)}
          </div>
          <p className="text-faint">Built at Big Berlin Hack 2026 · Not a medical device</p>
        </footer>
      </main>
    </div>
  )
}

function Step({ n, title, text, children }: { n: number; title: string; text: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl bg-stage ring-1 ring-black/5" style={{ aspectRatio: 1200 / 973 }}>{children}</div>
      <p className="mt-5 flex items-center gap-2.5 font-semibold">
        <span className="grid size-6 place-items-center rounded-full bg-accent text-[13px] text-white">{n}</span>
        {title}
      </p>
      <p className="mt-1.5 leading-relaxed text-muted">{text}</p>
    </div>
  )
}
