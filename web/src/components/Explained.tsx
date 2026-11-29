import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { sources as findSources, type Explanation, type Finding, type Source } from '../lib/api'
import { describe, type LungChange } from '../lib/changes'

interface SummaryProps {
  data: Explanation | null
  error: string | null
  changed: LungChange[]
  language: string
  /** Index of the summary sentence being read aloud, or -1. */
  reading: number
}

/** The report retold as one plain text, what changed since the earlier X-ray, and where to read more. */
export function Summary({ data, error, changed, language, reading }: SummaryProps) {
  if (error) return <p className="mx-auto max-w-2xl rounded-2xl bg-card p-5 text-center text-muted">The report could not be explained: {error}</p>
  if (!data) return <SummarySkeleton />
  const topics = unique(data.findings)

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-[19px] leading-[1.7] text-pretty">
        {data.summary.map((s, i) => (
          <span key={i} className={`rounded-md box-decoration-clone transition-colors duration-300 ${reading === i ? 'bg-accent-soft text-ink' : ''}`}>
            {s}{i < data.summary.length - 1 ? ' ' : ''}
          </span>
        ))}
      </p>

      {changed.length > 0 && (
        <p className="mt-5 border-l-2 border-accent pl-4 text-[17px] leading-relaxed text-muted">
          {changed.slice(0, 2).map((c) => describe(c)).join(' ')}
        </p>
      )}

      {topics.map((f) => <Sources key={f.medical_name} finding={f} language={language} />)}
    </div>
  )
}

function unique(findings: Finding[]) {
  const seen = new Set<string>()
  return findings.filter((f) => f.medical_name && !seen.has(f.medical_name.toLowerCase()) && seen.add(f.medical_name.toLowerCase()))
}

/** Trusted patient-information pages about the finding, found with Tavily. */
function Sources({ finding, language }: { finding: Finding; language: string }) {
  const [list, setList] = useState<Source[] | null>(null)
  const topic = (language === 'de' ? finding.medical_name_local : finding.medical_name) || finding.medical_name
  useEffect(() => {
    let live = true
    setList(null)
    if (topic) findSources(topic, language).then((r) => live && setList(r.sources)).catch(() => live && setList([]))
    return () => { live = false }
  }, [topic, language])
  if (!list?.length) return null
  return (
    <div className="mt-6">
      <div className="mb-2 text-center text-sm text-muted">Read more about {topic}</div>
      <div className="flex flex-wrap justify-center gap-2">
        {list.map((s) => (
          <a key={s.url} href={s.url} target="_blank" rel="noreferrer"
            className="flex max-w-full items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1 text-[13px] text-muted transition-colors hover:border-ink/20 hover:text-ink">
            <span className="shrink-0 font-semibold whitespace-nowrap text-ink">{s.site}</span>
            <span className="truncate">{s.title}</span>
            <svg viewBox="0 0 12 12" className="size-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden><path d="M4 2h6v6M10 2 3 9" /></svg>
          </a>
        ))}
      </div>
    </div>
  )
}

function SummarySkeleton() {
  return (
    <div className="mx-auto max-w-2xl space-y-3" aria-label="Explaining your report">
      {[100, 96, 98, 72].map((w, i) => (
        <div key={i} className="h-5 animate-pulse rounded-full bg-line/70" style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }} />
      ))}
    </div>
  )
}

/** What people with the same finding usually ask, answered in general terms. */
export function Questions({ data }: { data: Explanation | null }) {
  const [open, setOpen] = useState<number | null>(0)
  if (!data?.faq.length) return null
  return (
    <section className="mx-auto max-w-2xl">
      <h2 className="text-center text-[26px] font-semibold tracking-[-0.02em]">Questions answered</h2>
      <p className="mt-1 text-center text-muted">What people with the same finding often ask</p>
      <div className="mt-6 divide-y divide-line border-y border-line">
        {data.faq.map((q, i) => (
          <div key={i}>
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}
              className="flex w-full items-center justify-between gap-6 py-4 text-left text-[17px] font-medium">
              {q.question}
              <svg viewBox="0 0 16 16" className={`size-4 shrink-0 text-muted transition-transform duration-300 ${open === i ? 'rotate-45' : ''}`}
                fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M8 3v10M3 8h10" /></svg>
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }} className="overflow-hidden">
                  <p className="pb-5 text-[16px] leading-relaxed text-muted">{q.answer}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  )
}
