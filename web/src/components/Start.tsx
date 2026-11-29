import { useRef, useState } from 'react'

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
    <main className="mx-auto flex min-h-full max-w-xl flex-col justify-center px-4 py-16">
      <h1 className="text-[44px] leading-[1.05] font-semibold tracking-[-0.03em]">Understand your X-ray.</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-muted">
        Add your chest X-ray and the report from your radiologist. We redraw the X-ray as a clear picture, show where
        the finding is, and explain every sentence in plain words.
      </p>

      <div className="mt-10 overflow-hidden rounded-2xl border border-line bg-card">
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]) }}
          className={`flex w-full items-center gap-4 border-b border-line p-4 text-left transition-colors ${dragging ? 'bg-accent-soft' : 'hover:bg-paper'}`}
        >
          <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-stage">
            {preview ? <img src={preview} alt="" className="size-full object-cover" /> : <XrayIcon />}
          </div>
          <div className="min-w-0">
            <div className="font-medium">{image ? image.name : 'Your chest X-ray'}</div>
            <div className="text-sm text-muted">{image ? 'Click to choose another image' : 'Drop an image here, or click to choose. PNG or JPEG.'}</div>
          </div>
        </button>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => pick(e.target.files?.[0])} />

        <textarea
          value={report}
          onChange={(e) => setReport(e.target.value)}
          placeholder="Paste the text of your report here"
          rows={7}
          className="block w-full resize-none p-4 text-[15px] leading-relaxed outline-none placeholder:text-faint"
        />
      </div>

      <div className="mt-5 flex items-center gap-5">
        <button
          type="button"
          disabled={!ready}
          onClick={() => image && onSubmit(image, report)}
          className="h-12 rounded-full bg-ink px-6 font-medium text-white transition-opacity disabled:opacity-25"
        >
          Explain my X-ray
        </button>
        <button type="button" onClick={onExample} className="font-medium text-muted underline-offset-4 hover:text-ink hover:underline">
          Try an example
        </button>
      </div>

      <p className="mt-16 text-sm text-faint">
        An educational tool, not a diagnosis. Your doctor interprets your X-ray. Only use images without names on them.
      </p>
    </main>
  )
}

function XrayIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-7 text-faint" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M12 3v18M8 7c-2 0-4 1-4 4v5c0 2 1 3 3 3 2 0 2-2 2-4V8M16 7c2 0 4 1 4 4v5c0 2-1 3-3 3-2 0-2-2-2-4V8" />
    </svg>
  )
}
