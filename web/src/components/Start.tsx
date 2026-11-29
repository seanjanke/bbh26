import { useRef, useState } from 'react'
import { ThemeToggle } from './ThemeToggle'

interface Props {
  onSubmit: (image: Blob) => void
  onExample: () => void
}

const IMAGES = ['image/png', 'image/jpeg', 'image/webp']

export function Start({ onSubmit, onExample }: Props) {
  const [dragging, setDragging] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const pick = (f: File | undefined) => { if (f && IMAGES.includes(f.type)) onSubmit(f) }

  return (
    <div className="min-h-full">
      <div className="fixed top-4 right-4"><ThemeToggle /></div>

      <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
        <h1 className="text-[44px] leading-[1.05] font-semibold tracking-[-0.03em]">Understand your X-ray.</h1>
        <p className="mt-4 text-[18px] leading-relaxed text-balance text-muted">
          See what your chest X-ray shows, drawn on your own X-ray and explained in plain words.
        </p>

        <button
          type="button"
          aria-label="Choose your chest X-ray"
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]) }}
          className={`group mt-10 flex w-full flex-col items-center rounded-2xl border-2 border-dashed px-6 py-12 transition-colors ${
            dragging ? 'border-accent bg-accent-soft' : 'border-faint/60 hover:border-faint'
          }`}
        >
          <span className="grid size-11 place-items-center rounded-full bg-plate text-muted transition-colors group-hover:text-ink">
            <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M10 13V3.5M6 7.5l4-4 4 4M3.5 13v2a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-2" />
            </svg>
          </span>
          <span className="mt-3 font-medium">Drop your chest X-ray here</span>
          <span className="mt-0.5 text-sm text-muted">or click to choose · PNG or JPEG</span>
        </button>
        <input ref={input} type="file" accept={IMAGES.join(',')} hidden onChange={(e) => pick(e.target.files?.[0])} />

        <button type="button" onClick={onExample} className="mt-6 font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
          Try an example
        </button>
      </main>
    </div>
  )
}
