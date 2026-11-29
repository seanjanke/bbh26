import { useEffect, useMemo, useRef, useState } from 'react'
import { Questions, Summary } from './components/Explained'
import { BigPanel, ThreeUp } from './components/Panels'
import { ThemeToggle } from './components/ThemeToggle'
import { Start } from './components/Start'
import { compare, explain, readReport, LANGUAGES, redraw, VOICE_LANGUAGES, type Comparison, type Explanation, type Redraw } from './lib/api'
import { useAnatomy } from './lib/anatomy'
import { useNarrator, type NarratorState } from './lib/narrator'

interface Case { id: number; image: Blob; imageUrl: string; report: Blob; example: boolean }

export default function App() {
  const [current, setCurrent] = useState<Case | null>(null)
  const [ratio, setRatio] = useState(1200 / 973)
  const [language, setLanguage] = useState('en')
  const [drawing, setDrawing] = useState<Redraw | null>(null)
  const [drawingError, setDrawingError] = useState<string | null>(null)
  const [reportText, setReportText] = useState<string | null>(null)
  const [explanation, setExplanation] = useState<Explanation | null>(null)
  const [explainError, setExplainError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [earlierUrl, setEarlierUrl] = useState<string | null>(null)
  const [comparison, setComparison] = useState<Comparison | null>(null)
  const [comparing, setComparing] = useState(false)
  const [compareError, setCompareError] = useState<string | null>(null)
  const caseId = useRef(0)
  const findings = useMemo(() => explanation?.findings ?? [], [explanation])
  const { host, anatomy } = useAnatomy(drawing, findings, comparison)
  const script = useMemo(() => explanation ? [explanation.headline, ...explanation.summary] : [], [explanation])
  const narrator = useNarrator(script, language)
  const canListen = !!explanation && VOICE_LANGUAGES.includes(language)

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
    const id = ++caseId.current
    const imageUrl = URL.createObjectURL(image)
    setCurrent({ id, image, report, example, imageUrl })
    setReportText(null); setExplanation(null); setExplainError(null)
    setEarlierUrl(null); setComparison(null); setCompareError(null); setComparing(false)
    const img = new Image()
    img.onload = () => caseId.current === id && setRatio(img.naturalWidth / img.naturalHeight)
    img.src = imageUrl
    window.scrollTo(0, 0)
    return id
  }

  /** What changed in the lungs between an earlier X-ray of the same chest and this one. */
  async function compareWith(id: number, image: Blob, earlier: Blob) {
    setEarlierUrl(URL.createObjectURL(earlier))
    setComparing(true); setCompareError(null); setComparison(null)
    try {
      const result = await compare(image, earlier)
      if (caseId.current === id) setComparison(result)
    } catch (e) {
      if (caseId.current === id) setCompareError((e as Error).message)
    } finally {
      if (caseId.current === id) setComparing(false)
    }
  }

  // The example comes as a pair, so it shows the changes straight away.
  async function example() {
    const [image, report, earlier] = await Promise.all(
      ['/example/xray.png', '/example/report.png', '/example/earlier.png'].map((u) => fetch(u).then((r) => r.blob())),
    )
    compareWith(start(image, report, true), image, earlier)
  }

  if (!current) return <Start onSubmit={start} onExample={example} />

  return (
    <div className="min-h-full">
      {/* F13's redraw, laid out but never shown: the panels read the anatomy from it. */}
      <div ref={host} aria-hidden className="drawing pointer-events-none invisible fixed top-0 left-0 -z-10 size-[400px]" />

      <header className="sticky top-0 z-10 border-b border-line bg-paper/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <button type="button" onClick={() => setCurrent(null)} className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="size-2.5 rounded-full bg-accent" aria-hidden />
            <span className="hidden sm:inline">Understand your X-ray</span>
          </button>
          <div className="flex items-center gap-2 sm:gap-3">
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
              New
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-12 pb-28">
        <div className="flex flex-col items-center text-center">
          <h1 className={`max-w-3xl text-[30px] leading-tight font-semibold tracking-[-0.02em] text-balance transition-colors sm:text-[38px] ${narrator.index === 0 ? 'text-accent' : ''}`}>
            {explanation?.headline ?? <span className="text-faint">{explainError ? 'Your X-ray' : reportText ? 'Explaining your report…' : 'Reading your report…'}</span>}
          </h1>
          <div className="mt-5 h-11">
            {canListen && <ListenButton state={narrator.state === 'loading' && narrator.index > 0 ? 'playing' : narrator.state} onClick={narrator.toggle} />}
          </div>
        </div>

        <div className="mt-10">
          <ThreeUp
            ratio={ratio}
            imageUrl={current.imageUrl}
            earlierUrl={earlierUrl}
            comparing={comparing}
            compareError={compareError}
            onEarlier={(f) => compareWith(current.id, current.image, f)}
            anatomy={anatomy}
            findings={explanation?.findings ?? null}
            redrawError={drawingError}
            onRetry={() => setAttempt((a) => a + 1)}
          />
        </div>

        <div className="mt-16">
          <Summary data={explanation} error={explainError} changed={anatomy?.changed ?? []} language={language} reading={narrator.index - 1} />
        </div>

        <div className="mt-20">
          <BigPanel
            ratio={ratio}
            imageUrl={current.imageUrl}
            redraw={drawing}
            anatomy={anatomy}
            findings={findings}
            changes={comparison}
            error={drawingError}
            onRetry={() => setAttempt((a) => a + 1)}
          />
        </div>

        <div className="mt-24">
          <Questions data={explanation} />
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
