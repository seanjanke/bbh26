import { useEffect, useState } from 'react'
import { Report } from './components/Report'
import { Stage } from './components/Stage'
import { Start } from './components/Start'
import { explain, LANGUAGES, lobes, redraw, type Explanation, type Redraw } from './lib/api'

interface Case { image: Blob; imageUrl: string; report: string }

export default function App() {
  const [current, setCurrent] = useState<Case | null>(null)
  const [language, setLanguage] = useState('en')
  const [drawing, setDrawing] = useState<Redraw | null>(null)
  const [drawingError, setDrawingError] = useState<string | null>(null)
  const [explanation, setExplanation] = useState<Explanation | null>(null)
  const [explainError, setExplainError] = useState<string | null>(null)
  const [lobesSvg, setLobesSvg] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => { lobes().then((l) => setLobesSvg(l.svg)).catch(() => {}) }, [])

  // F13 redraws the X-ray; it does not depend on the language.
  useEffect(() => {
    if (!current) return
    let live = true
    setDrawing(null); setDrawingError(null)
    redraw(current.image).then((r) => live && setDrawing(r)).catch((e) => live && setDrawingError(e.message))
    return () => { live = false }
  }, [current, attempt])

  useEffect(() => {
    if (!current) return
    let live = true
    setExplanation(null); setExplainError(null)
    explain(current.report, language).then((r) => live && setExplanation(r)).catch((e) => live && setExplainError(e.message))
    return () => { live = false }
  }, [current, language])

  function start(image: Blob, report: string) {
    setCurrent({ image, report, imageUrl: URL.createObjectURL(image) })
    window.scrollTo(0, 0)
  }

  async function example() {
    const [image, report] = await Promise.all([
      fetch('/example/xray.png').then((r) => r.blob()),
      fetch('/example/report.txt').then((r) => r.text()),
    ])
    start(image, report)
  }

  if (!current) return <Start onSubmit={start} onExample={example} />

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-10 border-b border-line bg-paper/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <button type="button" onClick={() => setCurrent(null)} className="font-semibold tracking-tight">
            Understand your X-ray
          </button>
          <div className="flex items-center gap-3">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Language"
              className="h-9 rounded-full border border-line bg-card px-3 text-sm font-medium outline-none"
            >
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
            <button type="button" onClick={() => setCurrent(null)} className="h-9 rounded-full bg-ink px-4 text-sm font-medium text-white">
              New X-ray
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-10 pb-24">
        <h1 className="max-w-3xl text-[32px] leading-tight font-semibold tracking-[-0.02em]">
          {explanation?.headline ?? <span className="text-faint">Reading your report…</span>}
        </h1>
        <p className="mt-3 text-sm text-faint">An educational tool, not a diagnosis. Your doctor explains what this means for you.</p>

        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="lg:sticky lg:top-24">
              <Stage imageUrl={current.imageUrl} redraw={drawing} findings={explanation?.findings ?? []} error={drawingError} onRetry={() => setAttempt((a) => a + 1)} />
            </div>
          </div>
          <div className="lg:col-span-5">
            <Report data={explanation} lobesSvg={lobesSvg} error={explainError} />
          </div>
        </div>
      </main>
    </div>
  )
}
