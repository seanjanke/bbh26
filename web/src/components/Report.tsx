import { useLayoutEffect, useRef, useState } from 'react'
import type { Explanation } from '../lib/api'
import { markLobes } from '../lib/highlight'

interface Props {
  data: Explanation | null
  lobesSvg: string | null
  error: string | null
}

export function Report({ data, lobesSvg, error }: Props) {
  if (error) return <p className="rounded-2xl bg-card p-5 text-muted">The report could not be explained: {error}</p>
  if (!data) return <ReportSkeleton />

  return (
    <div className="space-y-10">
      {data.findings.length > 0 && (
        <section>
          <SectionTitle>Where it is</SectionTitle>
          <div className="flex gap-5 rounded-2xl border border-line bg-card p-5">
            {lobesSvg && <Lobes svg={lobesSvg} data={data} />}
            <div className="min-w-0 space-y-4">
              {data.findings.map((f, i) => (
                <div key={i}>
                  <div className="font-semibold">{f.title}</div>
                  <p className="mt-1 text-[15px] leading-relaxed text-muted">{f.plain}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section>
        <SectionTitle>Your report, sentence by sentence</SectionTitle>
        <ol className="space-y-3">
          {data.sentences.map((s, i) => <SentenceCard key={i} plain={s.plain} original={s.original} kind={s.kind} terms={data.terms} />)}
        </ol>
      </section>

      {data.questions.length > 0 && (
        <section>
          <SectionTitle>Questions for your doctor</SectionTitle>
          <ul className="space-y-2">
            {data.questions.map((q, i) => (
              <li key={i} className="rounded-2xl border border-line bg-card px-5 py-4 text-[15px] leading-relaxed">{q}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">{children}</h2>
}

function Lobes({ svg, data }: { svg: string; data: Explanation }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { if (ref.current) markLobes(ref.current, data.findings) }, [svg, data])
  return (
    <div className="w-28 shrink-0">
      <div ref={ref} className="drawing aspect-square" dangerouslySetInnerHTML={{ __html: svg }} />
      <div className="mt-1 flex justify-between text-[11px] font-medium tracking-wide text-faint uppercase">
        <span>Right</span><span>Left</span>
      </div>
    </div>
  )
}

const KIND = {
  finding: { label: 'Finding', dot: 'bg-accent', text: 'text-accent' },
  normal: { label: 'Normal', dot: 'bg-[#2f9e6e]', text: 'text-[#2f9e6e]' },
  other: null,
} as const

function SentenceCard({ plain, original, kind, terms }: {
  plain: string; original: string; kind: keyof typeof KIND; terms: Explanation['terms']
}) {
  const [open, setOpen] = useState<string | null>(null)
  const active = terms.find((t) => t.term === open)
  const tag = KIND[kind]
  return (
    <li className="rounded-2xl border border-line bg-card px-5 py-4">
      {tag && (
        <div className={`mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase ${tag.text}`}>
          <span className={`size-1.5 rounded-full ${tag.dot}`} />{tag.label}
        </div>
      )}
      <p className="text-[16px] leading-relaxed">{plain}</p>
      <p className="mt-2 text-sm leading-relaxed text-faint">
        <Highlighted text={original} terms={terms} open={open} onToggle={(t) => setOpen(open === t ? null : t)} />
      </p>
      {active && (
        <div className="mt-3 rounded-xl bg-accent-soft px-4 py-3 text-sm leading-relaxed">
          <span className="font-semibold">{active.term}</span>: {active.plain}
        </div>
      )}
    </li>
  )
}

/** The report's own words, with every medical term tappable. */
function Highlighted({ text, terms, open, onToggle }: {
  text: string; terms: Explanation['terms']; open: string | null; onToggle: (t: string) => void
}) {
  const found = terms
    .filter((t) => t.term.length > 2 && text.toLowerCase().includes(t.term.toLowerCase()))
    .sort((a, b) => b.term.length - a.term.length)
  if (!found.length) return <>{text}</>
  const pattern = new RegExp(`(${found.map((t) => t.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  return (
    <>
      {text.split(pattern).map((part, i) => {
        const term = found.find((t) => t.term.toLowerCase() === part.toLowerCase())
        if (!term) return <span key={i}>{part}</span>
        return (
          <button
            key={i}
            type="button"
            onClick={() => onToggle(term.term)}
            className={`underline decoration-dotted decoration-2 underline-offset-[3px] transition-colors ${open === term.term ? 'text-ink decoration-accent' : 'text-muted decoration-faint hover:text-ink'}`}
          >
            {part}
          </button>
        )
      })}
    </>
  )
}

function ReportSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-2xl bg-line/60" style={{ animationDelay: `${i * 120}ms` }} />
      ))}
    </div>
  )
}
