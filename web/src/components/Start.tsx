import { useRef, useState } from 'react'
import { ThemeToggle } from './ThemeToggle'

interface Props {
  onSubmit: (image: Blob, report: string) => void
  onExample: () => void
}

export function Start({ onSubmit, onExample }: Props) {
  const [image, setImage] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [report, setReport] = useState('')
  const [dragging, setDragging] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  function pick(file: File | undefined) {
    if (!file || !file.type.startsWith('image/')) return
    setImage(file)
    setPreview(URL.createObjectURL(file))
  }

  const ready = image && report.trim().length > 20

  return (
    <div className="min-h-full">
      <div className="fixed top-4 right-4"><ThemeToggle /></div>

      <main className="mx-auto flex min-h-full max-w-xl flex-col justify-center px-4 py-16">
        <h1 className="text-[44px] leading-[1.05] font-semibold tracking-[-0.03em]">Understand your X-ray.</h1>
        <p className="mt-4 text-[18px] leading-relaxed text-muted">
          See what your radiologist found, drawn on your own X-ray and explained in plain words.
        </p>

        <div className="mt-10 space-y-6">
          <section>
            <Label>Your X-ray</Label>
            <button
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]) }}
              className={`group w-full rounded-2xl border-2 border-dashed transition-colors ${
                dragging ? 'border-accent bg-accent-soft' : 'border-faint/60 hover:border-faint'
              } ${preview ? 'p-3' : 'px-6 py-10'}`}
            >
              {preview ? (
                <div className="flex items-center gap-4 text-left">
                  <img src={preview} alt="" className="size-16 shrink-0 rounded-xl bg-stage object-cover" />
                  <div className="min-w-0">
                    <div className="truncate font-medium">{image?.name}</div>
                    <div className="text-sm text-muted">Click or drop to replace</div>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center">
                  <span className="grid size-11 place-items-center rounded-full bg-plate text-muted transition-colors group-hover:text-ink">
                    <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M10 13V3.5M6 7.5l4-4 4 4M3.5 13v2a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-2" />
                    </svg>
                  </span>
                  <div className="mt-3 font-medium">Drop your chest X-ray here</div>
                  <div className="mt-0.5 text-sm text-muted">or click to choose a file · PNG or JPEG</div>
                </div>
              )}
            </button>
            <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />
          </section>

          <section>
            <Label htmlFor="report">Your report</Label>
            <textarea
              id="report"
              value={report}
              onChange={(e) => setReport(e.target.value)}
              placeholder="Paste the text your radiologist wrote, from the letter or your patient portal"
              rows={6}
              className="block w-full resize-none rounded-2xl border border-line bg-card p-4 text-[15px] leading-relaxed outline-none transition-colors placeholder:text-faint focus:border-faint"
            />
          </section>
        </div>

        <div className="mt-6 flex items-center gap-5">
          <button
            type="button"
            disabled={!ready}
            onClick={() => image && onSubmit(image, report)}
            className="h-12 rounded-full bg-ink px-6 font-medium text-paper transition-opacity disabled:opacity-25"
          >
            Explain my X-ray
          </button>
          <button type="button" onClick={onExample} className="font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
            Try an example
          </button>
        </div>
      </main>
    </div>
  )
}

function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return <label htmlFor={htmlFor} className="mb-2 block text-sm font-medium">{children}</label>
}
