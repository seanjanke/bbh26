import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { HERO_FINDING } from '../../lib/heroFinding'
import { useSvg } from '../../lib/svg'
import { Logo } from '../Logo'
import { FindingOverlay } from '../Overlays'
import { PARTNERS, UploadIcon, useUpload, type HomeProps } from './shared'

const PARTS = ['clavicle', 'rib', 'lung', 'vertebra', 'scapula', 'intervertebral disc']

/** v6 · Line art: F13's vector drawing of the example draws itself in, line by line, then the finding lights up. */
export function HomeV6({ onSubmit, onExample }: HomeProps) {
  const up = useUpload(onSubmit)
  return (
    <div {...up.dropZone} className="relative min-h-dvh overflow-hidden bg-[#f6fafd]">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgb(38_183_255/0.07)_1px,transparent_1px),linear-gradient(90deg,rgb(38_183_255/0.07)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />

      <header className="relative mx-auto flex h-16 max-w-6xl items-center justify-center px-4"><Logo /></header>

      <main className="relative mx-auto max-w-6xl px-4 pt-12 pb-20 text-center sm:pt-16">
        <h1 className="mx-auto max-w-3xl text-[44px] leading-[1.02] font-semibold tracking-[-0.045em] text-balance sm:text-[70px]">
          See what your doctor sees
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-[18px] leading-relaxed text-balance text-muted sm:text-[19px]">
          Xplain redraws your X‑Ray part by part, marks what matters, and explains it in plain words.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button type="button" onClick={up.open} className="flex h-12 items-center gap-2.5 rounded-full bg-ink px-6 font-semibold text-white transition-colors hover:bg-accent">
            <UploadIcon /> Upload your X‑Ray
          </button>
          <button type="button" onClick={onExample} className="flex h-12 items-center rounded-full bg-white px-6 font-medium ring-1 ring-black/10 transition-shadow hover:ring-black/25">
            Try an example
          </button>
        </div>
        <p className={`mt-3 text-sm ${up.error ? 'text-accent' : 'text-faint'}`}>{up.note ?? 'PNG, JPEG or DICOM · or drop it anywhere'}</p>
        {up.fileInput}

        <button type="button" onClick={onExample} aria-label="Open the example" className="group relative mx-auto mt-14 block w-full max-w-3xl">
          <LineArt />
        </button>

        <div className="mx-auto mt-8 max-w-2xl">
          <p className="text-sm text-muted">F13 redraws your X‑Ray as a vector drawing and names every part it finds:</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {PARTS.map((p) => <span key={p} className="rounded-full bg-white px-3 py-1 font-mono text-xs text-ink/70 ring-1 ring-black/[0.07]">{p}</span>)}
            <span className="rounded-full bg-accent px-3 py-1 font-mono text-xs text-white">finding</span>
          </div>
        </div>

        <p className="mt-20 text-sm text-faint">Built with {PARTNERS.join(' · ')} · Not a medical device</p>
      </main>
      {up.dragging && <div className="pointer-events-none fixed inset-3 z-10 rounded-[28px] border-2 border-dashed border-accent bg-accent/5" />}
    </div>
  )
}

/** The drawing as thin lines over a faint copy of the X‑Ray; hovering brings the X‑Ray up behind it. */
function LineArt() {
  const host = useRef<HTMLDivElement>(null)
  const [svg, setSvg] = useState<string | null>(null)
  useEffect(() => {
    // Revalidate: during a deploy the old server can answer with the page instead, and that must not stick.
    fetch('/example/redraw.svg', { cache: 'no-cache' })
      .then((r) => (r.headers.get('content-type')?.includes('svg') ? r.text() : null))
      .then(setSvg)
      .catch(() => {})
  }, [])
  useSvg(host, svg)
  useLayoutEffect(() => {
    host.current?.querySelectorAll('path').forEach((p, i) => {
      p.setAttribute('pathLength', '1')
      p.style.animationDelay = `${Math.min(i * 12, 1400)}ms`
    })
  }, [svg])

  return (
    <div className="relative" style={{ aspectRatio: 1200 / 973 }}>
      <img src="/example/xray.png" alt="" draggable={false} className="absolute inset-0 size-full rounded-3xl object-contain opacity-[0.08] grayscale transition-opacity duration-500 group-hover:opacity-40" />
      <div
        ref={host}
        aria-hidden
        className="absolute inset-0 [&_path]:[animation:line-draw_1.6s_ease-out_both] [&_path]:fill-transparent [&_path]:stroke-[#1e2a36] [&_path]:[stroke-dasharray:1] [&_path]:[stroke-dashoffset:1] [&_path]:[stroke-width:1.6] [&>svg]:size-full"
      />
      {svg && (
        <div className="absolute inset-0 [animation:fade-in_0.8s_ease-out_2.6s_both]">
          <FindingOverlay viewBox={HERO_FINDING.viewBox} paths={HERO_FINDING.paths} />
        </div>
      )}
    </div>
  )
}
