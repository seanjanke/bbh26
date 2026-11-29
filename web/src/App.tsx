import { useEffect, useRef, useState } from 'react'
import { Report } from './components/Report'
import { Stage } from './components/Stage'
import { Start } from './components/Start'
import { compare, explain, LANGUAGES, lobes, redraw, type Comparison, type Explanation, type Redraw } from './lib/api'

interface Case { image: Blob; imageUrl: string; report: string; example: boolean }

export default function App() {
  const [current, setCurrent] = useState<Case | null>(null)
  const [language, setLanguage] = useState('en')
  const [drawing, setDrawing] = useState<Redraw | null>(null)
  const [drawingError, setDrawingError] = useState<string | null>(null)
  const [explanation, setExplanation] = useState<Explanation | null>(null)
  const [explainError, setExplainError] = useState<string | null>(null)
  const [lobesSvg, setLobesSvg] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [comparison, setComparison] = useState<Comparison | null>(null)
  const [comparing, setComparing] = useState(false)
  const [compareError, setCompareError] = useState<string | null>(null)
  const secondInput = useRef<HTMLInputElement>(null)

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

  function start(image: Blob, report: string, example = false) {
    setCurrent({ image, report, example, imageUrl: URL.createObjectURL(image) })
    setComparison(null); setCompareError(null)
    window.scrollTo(0, 0)
  }

  async function compareWith(second: Blob | undefined) {
    if (!current || !second) return
    setComparing(true); setCompareError(null)
    try { setComparison(await compare(current.image, second)) }
    catch (e) { setCompareError((e as Error).message) }
    finally { setComparing(false) }
  }

  async function compareExample() {
    compareWith(await fetch('/example/followup.png').then((r) => r.blob()))
  }

  async function example() {
    const [image, report] = await Promise.all([
      fetch('/example/xray.png').then((r) => r.blob()),
      fetch('/example/report.txt').then((r) => r.text()),
    ])
    start(image, report, true)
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
              <Stage imageUrl={current.imageUrl} redraw={drawing} findings={explanation?.findings ?? []} error={drawingError} onRetry={() => setAttempt((a) => a + 1)} changes={comparison} />
              {drawing && !comparison && (
                <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-line bg-card p-5">
                  <div>
                    <div className="font-semibold">{current.example ? 'See how it changed after treatment' : 'Have an earlier or later X-ray?'}</div>
                    <p className="mt-1 text-sm text-muted">
                      {compareError ?? (current.example ? 'Compare with the same chest, X-rayed again after antibiotics.' : 'Compare the two and see what changed in your lungs.')}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={comparing}
                    onClick={() => (current.example ? compareExample() : secondInput.current?.click())}
                    className="h-10 shrink-0 rounded-full bg-ink px-5 text-sm font-medium text-white disabled:opacity-40"
                  >
                    {comparing ? 'Comparing…' : current.example ? 'Show changes' : 'Add X-ray'}
                  </button>
                  <input ref={secondInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => compareWith(e.target.files?.[0])} />
                </div>
              )}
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
