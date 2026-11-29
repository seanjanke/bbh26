import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { sources as findSources, nb, type Explanation, type Finding, type Source } from '../lib/api'

interface SummaryProps {
  data: Explanation | null
  error: string | null
  /** Index of the summary sentence being read aloud, or -1. */
  reading: number
}

/** What the X‑Ray shows in plain words, and where to read more. */
export function Summary({ data, error, reading }: SummaryProps) {
  if (error) return <p className="mx-auto max-w-2xl rounded-2xl bg-card p-5 text-center text-muted">Your X‑Ray could not be explained: {error}</p>
  if (!data) return <SummarySkeleton />
  const topic = data.findings.find((f) => f.medical_name)
  // Short paragraphs of about four sentences read easier than one block.
  const split = Math.ceil(data.summary.length / Math.max(1, Math.ceil(data.summary.length / 4)))
  const paragraphs = Array.from({ length: Math.ceil(data.summary.length / split) }, (_, n) => data.summary.slice(n * split, (n + 1) * split))

  return (
    <div className="mx-auto max-w-[680px]">
      <div className="space-y-[18px]">
        {paragraphs.map((p, n) => (
          <p key={n} className="text-[18px] leading-[31px] text-pretty">
            {p.map((s, j) => {
              const i = n * split + j
              return (
                <span key={i} className={`rounded-md box-decoration-clone transition-colors duration-300 ${reading === i ? 'bg-accent-soft' : ''}`}>
                  {nb(s)}{j < p.length - 1 ? ' ' : ''}
                </span>
              )
            })}
          </p>
        ))}
      </div>

      {topic && <Sources finding={topic} />}
    </div>
  )
}

/** Trusted patient-information pages about the finding, found with Tavily. */
function Sources({ finding }: { finding: Finding }) {
  const [list, setList] = useState<Source[] | null>(null)
  const topic = finding.medical_name
  useEffect(() => {
    let live = true
    setList(null)
    findSources(topic, 'en').then((r) => live && setList(r.sources)).catch(() => live && setList([]))
    return () => { live = false }
  }, [topic])
  if (!list?.length) return null
  return (
    <div className="mt-10 grid gap-4 sm:grid-cols-3" aria-label={`Read more about ${topic}`}>
      {list.slice(0, 3).map((s) => (
        <a key={s.url} href={s.url} target="_blank" rel="noreferrer"
          className="group flex flex-col gap-1.5 rounded-2xl border border-line px-5 py-[18px] transition-colors hover:border-ink/20">
          <span className="flex items-center justify-between gap-3">
            <span className="font-semibold">{s.site}</span>
            <svg viewBox="0 0 12 12" className="size-3.5 shrink-0 text-muted transition-colors group-hover:text-ink" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden><path d="M4 2h6v6M10 2 3 9" /></svg>
          </span>
          <span className="line-clamp-2 text-sm leading-5 text-muted">{title(s)}</span>
        </a>
      ))}
    </div>
  )
}

/** Page titles often end with the site's name, which the card already shows. */
function title(s: Source) {
  const site = s.site.toLowerCase()
  const parts = s.title.split(/\s+[|–—-]\s+/).filter((p) => !site.includes(p.toLowerCase()) && !p.toLowerCase().includes(site))
  return parts.join(' · ') || s.title
}

function SummarySkeleton() {
  return (
    <div className="mx-auto max-w-[680px] space-y-3" aria-label="Explaining your X‑Ray">
      {[100, 96, 98, 72].map((w, i) => (
        <div key={i} className="h-5 animate-pulse rounded-full bg-line/70" style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }} />
      ))}
    </div>
  )
}

/** What people with the same finding usually ask, answered in general terms. */
export function Questions({ data }: { data: Explanation | null }) {
  const [open, setOpen] = useState<number | null>(null)
  if (!data?.faq.length) return null
  return (
    <section className="mx-auto max-w-2xl">
      <h2 className="text-center text-[32px] font-semibold tracking-[-0.02em]">Questions answered</h2>
      <div className="mt-6 divide-y divide-line border-b border-line">
        {data.faq.map((q, i) => (
          <div key={i}>
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}
              className="flex w-full items-center justify-between gap-6 py-6 text-left text-[17px] font-medium">
              {nb(q.question)}
              <svg viewBox="0 0 16 16" className={`size-4 shrink-0 text-muted transition-transform duration-300 ${open === i ? 'rotate-45' : ''}`}
                fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M8 3v10M3 8h10" /></svg>
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }} className="overflow-hidden">
                  <p className="pb-7 text-[16px] leading-relaxed text-muted">{nb(q.answer)}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  )
}
