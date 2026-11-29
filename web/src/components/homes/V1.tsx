import { Mark } from '../Logo'
import { ExampleFilm, PARTNERS, UploadIcon, useUpload, type HomeProps } from './shared'

/** v1 · Reading room: dark like the room radiologists read X‑Rays in; the film glows in the middle. */
export function HomeV1({ onSubmit, onExample }: HomeProps) {
  const up = useUpload(onSubmit)
  return (
    <div {...up.dropZone} className="relative min-h-dvh overflow-hidden bg-[#07090c] text-white">
      {/* The light of a viewing box, behind the film. */}
      <div aria-hidden className="pointer-events-none absolute top-[38%] left-1/2 h-[620px] w-[900px] -translate-x-1/2 rounded-full bg-[#26b7ff] opacity-[0.13] blur-[120px]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.06)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />

      <header className="relative mx-auto flex h-16 max-w-6xl items-center justify-center px-4">
        <span className="flex items-center gap-2 text-[19px] font-semibold tracking-[-0.03em]"><Mark className="size-6" />Xplain</span>
      </header>

      <main className="relative mx-auto max-w-6xl px-4 pt-14 pb-24 text-center sm:pt-20">
        <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-sm text-white/70">
          <span className="size-1.5 rounded-full bg-[#26b7ff]" aria-hidden />
          Your X‑Ray, explained in plain words
        </p>
        <h1 className="mx-auto mt-7 max-w-4xl text-[46px] leading-[1.02] font-semibold tracking-[-0.04em] text-balance sm:text-[76px]">
          See what your doctor sees
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-[18px] leading-relaxed text-balance text-white/60 sm:text-[20px]">
          Xplain draws what matters onto your X‑Ray and tells you what it means. Drop it anywhere on this page.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={up.open}
            className="flex h-13 items-center gap-2.5 rounded-full bg-white px-7 font-semibold text-[#07090c] transition-transform hover:scale-[1.02] active:scale-[0.99]"
          >
            <UploadIcon />
            Upload your X‑Ray
          </button>
          <button type="button" onClick={onExample} className="flex h-13 items-center rounded-full border border-white/15 px-7 font-medium text-white/85 transition-colors hover:border-white/35 hover:text-white">
            Try an example
          </button>
        </div>
        <p className={`mt-4 text-sm ${up.error ? 'text-[#26b7ff]' : 'text-white/40'}`}>{up.note ?? 'PNG, JPEG or DICOM from the hospital'}</p>

        <button type="button" onClick={onExample} aria-label="Open the example" className="group relative mx-auto mt-16 block w-full max-w-3xl sm:mt-20">
          <div className="rounded-[34px] border border-white/10 bg-white/[0.03] p-2.5 shadow-[0_40px_120px_-30px_rgb(38_183_255/0.35)] transition-transform duration-500 group-hover:-translate-y-1">
            <ExampleFilm rounded="rounded-[26px]" />
          </div>
          <div className="absolute top-6 right-6 hidden max-w-[260px] rounded-2xl border border-white/10 bg-[#0d1117]/85 px-4 py-3 text-left backdrop-blur-md sm:block">
            <p className="flex items-center gap-2 text-[15px] font-semibold"><span className="size-2 rounded-full bg-[#26b7ff]" />Cloudy patch, right lung</p>
            <p className="mt-1 text-sm text-white/55">Often seen with pneumonia.</p>
          </div>
        </button>

        <div className="mx-auto mt-24 grid max-w-5xl gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 text-left sm:grid-cols-3">
          {[
            ['Marked on your own film', 'F13 redraws your X‑Ray, so the finding sits exactly where it is on your image.'],
            ['Tap any part to learn it', 'Lungs, ribs, collarbone. Touch a part and see what it is and what doctors look for.'],
            ['Before and after', 'Add an earlier X‑Ray. Xplain lines the two up and shows what changed.'],
          ].map(([t, d]) => (
            <div key={t} className="bg-[#0a0d11] p-7">
              <h2 className="font-semibold">{t}</h2>
              <p className="mt-2 leading-relaxed text-white/55">{d}</p>
            </div>
          ))}
        </div>

        <p className="mt-20 text-sm text-white/40">
          Built with {PARTNERS.join(' · ')} · Not a medical device
        </p>
      </main>
      {up.dragging && <div className="pointer-events-none fixed inset-3 z-10 rounded-[32px] border-2 border-dashed border-[#26b7ff] bg-[#26b7ff]/10" />}
      {up.fileInput}
    </div>
  )
}
