import { useRef, useState } from 'react'
import { ThemeToggle } from './ThemeToggle'

interface Props {
  onSubmit: (image: Blob, report: Blob) => void
  onExample: () => void
}

const IMAGES = ['image/png', 'image/jpeg', 'image/webp']

export function Start({ onSubmit, onExample }: Props) {
  const [image, setImage] = useState<File | null>(null)
  const [report, setReport] = useState<File | null>(null)

  return (
    <div className="min-h-full">
      <div className="fixed top-4 right-4"><ThemeToggle /></div>

      <main className="mx-auto flex min-h-full max-w-xl flex-col justify-center px-4 py-16">
        <h1 className="text-[44px] leading-[1.05] font-semibold tracking-[-0.03em]">Understand your X-ray.</h1>
        <p className="mt-4 text-[18px] leading-relaxed text-muted">
          See what your radiologist found, drawn on your own X-ray and explained in plain words.
        </p>

        <div className="mt-10 space-y-6">
          <Drop
            label="Your X-ray"
            title="Drop your chest X-ray here"
            hint="or click to choose · PNG or JPEG"
            accept={IMAGES}
            file={image}
            onFile={setImage}
          />
          <Drop
            label="Your report"
            title="Drop a photo of your report here"
            hint="or click to choose · photo, screenshot or PDF"
            accept={[...IMAGES, 'application/pdf']}
            file={report}
            onFile={setReport}
          />
        </div>

        <div className="mt-6 flex items-center gap-5">
          <button
            type="button"
            disabled={!image || !report}
            onClick={() => image && report && onSubmit(image, report)}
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

interface DropProps {
  label: string
  title: string
  hint: string
  accept: string[]
  file: File | null
  onFile: (file: File) => void
}

function Drop({ label, title, hint, accept, file, onFile }: DropProps) {
  const [dragging, setDragging] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)

  function pick(f: File | undefined) {
    if (!f || !accept.includes(f.type)) return
    if (preview) URL.revokeObjectURL(preview)
    setPreview(f.type.startsWith('image/') ? URL.createObjectURL(f) : null)
    onFile(f)
  }

  return (
    <section>
      <div className="mb-2 text-sm font-medium">{label}</div>
      <button
        type="button"
        aria-label={file ? `${label}: ${file.name}. Click to replace.` : `${label}: ${title}`}
        onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]) }}
        className={`group w-full rounded-2xl border-2 border-dashed transition-colors ${
          dragging ? 'border-accent bg-accent-soft' : 'border-faint/60 hover:border-faint'
        } ${file ? 'p-3' : 'px-6 py-8'}`}
      >
        {file ? (
          <div className="flex items-center gap-4 text-left">
            {preview
              ? <img src={preview} alt="" className="size-16 shrink-0 rounded-xl bg-plate object-cover" />
              : <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-plate text-xs font-semibold text-muted">PDF</span>}
            <div className="min-w-0">
              <div className="truncate font-medium">{file.name}</div>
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
            <div className="mt-3 font-medium">{title}</div>
            <div className="mt-0.5 text-sm text-muted">{hint}</div>
          </div>
        )}
      </button>
      <input ref={input} type="file" accept={accept.join(',')} hidden onChange={(e) => pick(e.target.files?.[0])} />
    </section>
  )
}
