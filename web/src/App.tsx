import { useEffect, useMemo, useRef, useState } from 'react'
import { Report } from './components/Report'
import { Stage } from './components/Stage'
import { ThemeToggle } from './components/ThemeToggle'
import { Start } from './components/Start'
import { compare, explain, readReport, LANGUAGES, lobes, redraw, VOICE_LANGUAGES, type Comparison, type Explanation, type Redraw } from './lib/api'
import { useNarrator, type NarratorState } from './lib/narrator'

interface Case { image: Blob; imageUrl: string; report: Blob; example: boolean }

export default function App() {
  const [current, setCurrent] = useState<Case | null>(null)
  const [language, setLanguage] = useState('en')
  const [drawing, setDrawing] = useState<Redraw | null>(null)
  const [drawingError, setDrawingError] = useState<string | null>(null)
  const [reportText, setReportText] = useState<string | null>(null)
  const [explanation, setExplanation] = useState<Explanation | null>(null)
  const [explainError, setExplainError] = useState<string | null>(null)
  const [lobesSvg, setLobesSvg] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [comparison, setComparison] = useState<Comparison | null>(null)
  const [comparing, setComparing] = useState(false)
  const [compareError, setCompareError] = useState<string | null>(null)
  const secondInput = useRef<HTMLInputElement>(null)
  const script = useMemo(() => explanation ? [explanation.headline, ...explanation.sentences.map((s) => s.plain)] : [], [explanation])
  const narrator = useNarrator(script, language)
  const canListen = !!explanation && VOICE_LANGUAGES.includes(language)

  useEffect(() => { lobes().then((l) => setLobesSvg(l.svg)).catch(() => {}) }, [])

  // F13 redraws the X-ray; it does not depend on the language.
  useEffect(() => {
    if (!current) return
    let live = true
    setDrawing(null); setDrawingError(null)
    redraw(current.image).then((r) => live && setDrawing(r)).catch((e) => live && setDrawingError(e.message))
    return () => { live = false }
  }, [current, attempt])

  // Gemini reads the report from the photo once; switching language reuses the text.
  useEffect(() => {
    if (!current) return
    let live = true
    readReport(current.report).then((t) => live && setReportText(t)).catch((e) => live && setExplainError(e.message))
    return () => { live = false }
  }, [current])

  useEffect(() => {
    if (!reportText) return
    let live = true
    setExplanation(null); setExplainError(null)
    explain(reportText, language).then((r) => live && setExplanation(r)).catch((e) => live && setExplainError(e.message))
    return () => { live = false }
  }, [reportText, language])

  function start(image: Blob, report: Blob, example = false) {
    setCurrent({ image, report, example, imageUrl: URL.createObjectURL(image) })
    setReportText(null); setExplanation(null); setExplainError(null)
    setComparison(null); setCompareError(null)
    window.scrollTo(0, 0)
  }

  async function compareWith(earlier: Blob | undefined) {
    if (!current || !earlier) return
    setComparing(true); setCompareError(null)
    try { setComparison(await compare(current.image, earlier)) }
    catch (e) { setCompareError((e as Error).message) }
    finally { setComparing(false) }
  }

  async function compareExample() {
    compareWith(await fetch('/example/earlier.png').then((r) => r.blob()))
  }

  async function example() {
    const [image, report] = await Promise.all([
      fetch('/example/xray.png').then((r) => r.blob()),
      fetch('/example/report.png').then((r) => r.blob()),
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
            <ThemeToggle />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Language"
              className="h-9 rounded-full border border-line bg-card px-3 text-sm font-medium outline-none"
            >
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
            <button type="button" onClick={() => setCurrent(null)} className="h-9 rounded-full bg-ink px-4 text-sm font-medium text-paper">
              New X-ray
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-10 pb-24">
        <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
          <h1 className={`max-w-3xl text-[32px] leading-tight font-semibold tracking-[-0.02em] transition-colors ${narrator.index === 0 ? 'text-accent' : ''}`}>
            {explanation?.headline ?? <span className="text-faint">{reportText ? 'Explaining your report…' : 'Reading your report…'}</span>}
          </h1>
          {canListen && <ListenButton state={narrator.state === 'loading' && narrator.index > 0 ? 'playing' : narrator.state} onClick={narrator.toggle} />}
        </div>

        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="lg:sticky lg:top-24">
              <Stage imageUrl={current.imageUrl} redraw={drawing} findings={explanation?.findings ?? []} error={drawingError} onRetry={() => setAttempt((a) => a + 1)} changes={comparison} />
              {drawing && !comparison && (
                <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-line bg-card p-5">
                  <div>
                    <div className="font-semibold">{current.example ? 'See what changed since the last X-ray' : 'Have an earlier X-ray?'}</div>
                    <p className="mt-1 text-sm text-muted">
                      {compareError ?? (current.example ? 'Compare with the same chest, X-rayed before the illness.' : 'Add it and see what changed in your lungs since then.')}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={comparing}
                    onClick={() => (current.example ? compareExample() : secondInput.current?.click())}
                    className="h-10 shrink-0 rounded-full bg-ink px-5 text-sm font-medium text-paper disabled:opacity-40"
                  >
                    {comparing ? 'Comparing…' : current.example ? 'Show changes' : 'Add earlier X-ray'}
                  </button>
                  <input ref={secondInput} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => compareWith(e.target.files?.[0])} />
                </div>
              )}
            </div>
          </div>
          <div className="lg:col-span-5">
            <Report data={explanation} lobesSvg={lobesSvg} error={explainError} language={language} reading={narrator.index - 1} />
          </div>
        </div>
      </main>
    </div>
  )
}

function ListenButton({ state, onClick }: { state: NarratorState; onClick: () => void }) {
  const label = { idle: 'Listen', loading: 'Loading…', playing: 'Pause', paused: 'Resume', error: 'Try again' }[state]
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-11 shrink-0 items-center gap-2.5 rounded-full border border-line bg-card pr-5 pl-4 text-[15px] font-medium transition-colors hover:border-ink/20"
    >
      {state === 'playing' ? (
        <span className="flex h-4 items-end gap-[3px]" aria-hidden>
          {[0, 1, 2].map((i) => <span key={i} className="w-[3px] rounded-full bg-accent [animation:bars_0.9s_ease-in-out_infinite]" style={{ animationDelay: `${i * 0.15}s` }} />)}
        </span>
      ) : (
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M3 6h2l3-2.5v9L5 10H3z" /><path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.5a6 6 0 0 1 0 9" />
        </svg>
      )}
      {label}
    </button>
  )
}
