import { useRef, useState } from 'react'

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
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
        <h1 className="text-[44px] leading-[1.05] font-semibold tracking-[-0.03em]">Understand your X-Ray</h1>
        <p className="mt-4 text-[18px] leading-relaxed text-balance text-muted">
          See what your chest X-Ray shows, drawn on your own X-Ray and explained in plain words.
        </p>

        <button
          type="button"
          aria-label="Choose your chest X-Ray"
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]) }}
          className={`group mt-14 flex w-full flex-col items-center rounded-[28px] px-6 py-14 transition-[background-color,box-shadow] duration-200 ${
            dragging ? 'bg-accent-soft ring-2 ring-accent' : 'bg-plate hover:bg-dim/40'
          }`}
        >
          <span className="grid size-12 place-items-center rounded-full bg-card text-muted shadow-[0_1px_3px_rgb(0_0_0/0.08)] transition-colors group-hover:text-ink">
            <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M10 13V3.5M6 7.5l4-4 4 4M3.5 13v2a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-2" />
            </svg>
          </span>
          <span className="mt-3 font-medium">Drop your chest X-Ray here</span>
          <span className="mt-0.5 text-sm text-muted">PNG or JPEG</span>
        </button>
        <input ref={input} type="file" accept={IMAGES.join(',')} hidden onChange={(e) => pick(e.target.files?.[0])} />

        <button type="button" onClick={onExample} className="mt-6 font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
          Try an example
        </button>
      </main>
    </div>
  )
}
