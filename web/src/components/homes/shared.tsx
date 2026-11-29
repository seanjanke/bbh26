import { useRef, useState, type DragEvent } from 'react'
import { ACCEPT, toImage } from '../../lib/api'
import { HERO_FINDING } from '../../lib/heroFinding'
import { FindingOverlay } from '../Overlays'
import { Reveal } from '../Panels'

export interface HomeProps {
  onSubmit: (image: Blob) => void
  onExample: () => void
}

/** File picking and dropping for a start page: images go straight on, DICOM is converted first. */
export function useUpload(onSubmit: (image: Blob) => void) {
  const [dragging, setDragging] = useState(false)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)

  async function pick(f: File | undefined) {
    if (!f || reading) return
    setReading(true); setError(null)
    try { onSubmit(await toImage(f)) } catch (e) { setError((e as Error).message) } finally { setReading(false) }
  }

  return {
    dragging,
    reading,
    error,
    note: reading ? 'Reading your file…' : error,
    open: () => input.current?.click(),
    dropZone: {
      onDragOver: (e: DragEvent) => { e.preventDefault(); setDragging(true) },
      onDragLeave: () => setDragging(false),
      onDrop: (e: DragEvent) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]) },
    },
    fileInput: (
      <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
    ),
  }
}

/** The example X‑Ray with its finding swept in, as on the results page. */
export function ExampleFilm({ className = '', rounded = 'rounded-[28px]' }: { className?: string; rounded?: string }) {
  return (
    <div className={`relative overflow-hidden bg-stage ${rounded} ${className}`} style={{ aspectRatio: 1200 / 973 }}>
      <img src="/example/xray.png" alt="" draggable={false} className="absolute inset-0 size-full object-contain" />
      <Reveal><FindingOverlay viewBox={HERO_FINDING.viewBox} paths={HERO_FINDING.paths} /></Reveal>
    </div>
  )
}

export function UploadIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10 13V3.5M6 7.5l4-4 4 4M3.5 13v2a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-2" />
    </svg>
  )
}

export const PARTNERS = ['F13', 'Gemini', 'Gradium', 'Tavily']
