import { Logo } from '../Logo'
import { UploadIcon, useUpload, type HomeProps } from './shared'

const TITLE = 'See what your doctor sees'
const SLOGAN = 'Xplain redraws your X‑Ray part by part, marks what matters, and explains it in plain words.'

/**
 * v7 · Phones: the title, slogan and two buttons on a blue gradient card. Desktop: the same words over the drop
 * field, with "Try an example" below it.
 */
export function HomeV7({ onSubmit, onExample }: HomeProps) {
  const up = useUpload(onSubmit)
  return (
    <>
      {/* Phone */}
      <div className="p-3 sm:hidden">
        <div className="relative flex min-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden rounded-[32px] bg-[linear-gradient(180deg,#e6f6ff_0%,#d2efff_30%,#9ad8ff_62%,#4fb4fb_84%,#2a8ff0_100%)]">
          <Glow />
          <header className="relative flex h-16 items-center justify-center"><Logo /></header>
          <main className="relative flex flex-1 flex-col items-center justify-center px-6 pb-24 text-center">
            <h1 className="text-[44px] leading-[1.02] font-semibold tracking-[-0.045em] text-balance">{TITLE}</h1>
            <p className="mt-5 text-[18px] leading-relaxed text-balance text-ink/70">{SLOGAN}</p>
            <div className="mt-9 flex w-full max-w-xs flex-col gap-3">
              <button type="button" onClick={up.open} className="flex h-13 items-center justify-center gap-2.5 rounded-full bg-ink px-6 font-semibold text-white active:scale-[0.99]">
                <UploadIcon /> Upload your X‑Ray
              </button>
              <button type="button" onClick={onExample} className="flex h-13 items-center justify-center rounded-full bg-white/70 px-6 font-semibold text-ink ring-1 ring-white backdrop-blur-md active:scale-[0.99]">
                Try an example
              </button>
            </div>
            {up.note && <p className={`mt-4 text-sm ${up.error ? 'text-ink' : 'text-ink/60'}`}>{up.note}</p>}
          </main>
        </div>
      </div>

      {/* Desktop */}
      <div className="relative hidden min-h-full sm:block">
        <header className="absolute inset-x-0 top-0 mx-auto flex h-16 max-w-6xl items-center justify-center px-4"><Logo /></header>
        <main className="mx-auto flex min-h-dvh max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
          <h1 className="text-[70px] leading-[1.02] font-semibold tracking-[-0.045em] text-balance">{TITLE}</h1>
          <p className="mt-5 max-w-xl text-[19px] leading-relaxed text-balance text-muted">{SLOGAN}</p>

          <button
            type="button"
            aria-label="Choose your X‑Ray"
            onClick={up.open}
            {...up.dropZone}
            className={`group mt-14 flex w-full max-w-xl flex-col items-center rounded-[28px] border-2 border-dashed px-6 py-14 transition-colors duration-200 ${
              up.dragging ? 'border-accent bg-accent-soft' : 'border-ink/25 hover:border-ink/45'
            }`}
          >
            <span className="grid size-12 place-items-center rounded-full bg-plate text-muted transition-colors group-hover:text-ink"><UploadIcon /></span>
            <span className="mt-3 font-medium">Drop your X‑Ray here</span>
            <span className={`mt-0.5 text-sm ${up.error ? 'text-accent' : 'text-muted'}`}>{up.note ?? 'PNG, JPEG or DICOM from the hospital'}</span>
          </button>
          <button type="button" onClick={onExample} className="mt-6 font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
            Try an example
          </button>
        </main>
      </div>
      {up.fileInput}
    </>
  )
}

/** The light in the card: a deeper blue rising from the bottom, white sheen at the lower corners, a fine dot grid. */
function Glow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute inset-x-0 bottom-0 h-3/5 bg-[radial-gradient(75%_80%_at_50%_100%,#1a74e0_0%,transparent_100%)] opacity-90" />
      <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.45)_1.2px,transparent_1.5px)] [background-size:16px_16px] [mask-image:linear-gradient(to_bottom,transparent_35%,black_80%)]" />
      <div className="absolute -bottom-[9%] -left-[34%] h-[20%] w-[70%] rotate-[28deg] rounded-[50%] bg-white/90 blur-2xl" />
      <div className="absolute -right-[34%] -bottom-[9%] h-[20%] w-[70%] -rotate-[28deg] rounded-[50%] bg-white/90 blur-2xl" />
    </div>
  )
}
