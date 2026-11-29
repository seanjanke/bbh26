import { useEffect, useId, useState } from 'react'
import type { Comparison } from '../lib/api'
import type { LungShape } from '../lib/anatomy'

export const DENSER = '#f4703f'
export const CLEARER = '#14b8a6'

/** SVG ids must be unique on the page and safe inside url(#…). */
function useSvgId(name: string) {
  return `${name}-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
}

/** The finding on the real X-ray: its rib-separated lung shapes merged into one area with a clear edge. */
export function FindingOverlay({ viewBox, paths }: { viewBox: string; paths: string[] }) {
  const id = useSvgId('finding')
  return (
    <svg viewBox={viewBox} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
      <defs>
        <filter id={id} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius="22" result="grown" />
          <feMorphology in="grown" operator="erode" radius="22" result="closed" />
          <feGaussianBlur in="closed" stdDeviation="2" result="shape" />
          <feComponentTransfer in="shape" result="fill"><feFuncA type="linear" slope="0.4" /></feComponentTransfer>
          <feMorphology in="shape" operator="dilate" radius="5" result="outer" />
          <feComposite in="outer" in2="shape" operator="out" result="edge" />
          <feMerge result="mask"><feMergeNode in="fill" /><feMergeNode in="edge" /></feMerge>
          <feFlood floodColor={DENSER} result="color" />
          <feComposite in="color" in2="mask" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${id})`} fill="#000" className="[animation:finding-pulse_2.4s_ease-in-out_infinite]">
        {paths.map((d, i) => <path key={i} d={d} />)}
      </g>
    </svg>
  )
}

/** What changed since the earlier X-ray, drawn inside the lungs, with the lungs outlined for orientation. */
export function ChangesOverlay({ viewBox, lungs, changes, shown }: {
  viewBox: string; lungs: LungShape[]; changes: Comparison; shown: string[]
}) {
  const whole = useSvgId('lung-whole')
  const edge = useSvgId('lung-edge')
  const mask = useSvgId('lung-mask')
  const [, , w, h] = viewBox.split(/\s+/).map(Number)
  const scale = w && h ? `scale(${changes.width / w} ${changes.height / h})` : undefined
  // Each lung is smoothed on its own: smoothing both together would bridge the gap between the lung tops.
  const sides = (filter: string) => [true, false].map((right) => (
    <g key={String(right)} filter={`url(#${filter})`}>
      {lungs.filter((l) => l.right === right).map((l, i) => <path key={i} d={l.d} />)}
    </g>
  ))
  const closing = (
    <>
      <feMorphology in="SourceAlpha" operator="dilate" radius="40" result="grown" />
      <feMorphology in="grown" operator="erode" radius="40" result="closed" />
      <feGaussianBlur in="closed" stdDeviation="14" result="soft" />
      <feComponentTransfer in="soft" result="whole"><feFuncA type="discrete" tableValues="0 1" /></feComponentTransfer>
    </>
  )
  return (
    <svg viewBox={`0 0 ${changes.width} ${changes.height}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
      <defs>
        <filter id={whole} x="-25%" y="-25%" width="150%" height="150%">
          {closing}
          <feFlood floodColor="#fff" />
          <feComposite in2="whole" operator="in" />
        </filter>
        <filter id={edge} x="-25%" y="-25%" width="150%" height="150%">
          {closing}
          <feMorphology in="whole" operator="dilate" radius="2.5" result="outer" />
          <feComposite in="outer" in2="whole" operator="out" result="edge" />
          <feFlood floodColor="#fff" floodOpacity="0.55" />
          <feComposite in2="edge" operator="in" />
        </filter>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width={changes.width} height={changes.height}>
          <g transform={scale}>{sides(whole)}</g>
        </mask>
      </defs>
      <g transform={scale}>{sides(edge)}</g>
      <g mask={`url(#${mask})`}>
        {changes.layers.filter((l) => shown.includes(l.direction)).map((l, i) => {
          const color = l.direction === 'clearer' ? CLEARER : DENSER
          return (
            <path key={i} d={l.d} fillRule="evenodd" fill={color} fillOpacity={l.level === 1 ? 0.32 : 0.22}
              stroke={l.level === 1 ? color : 'none'} strokeWidth={2} vectorEffect="non-scaling-stroke" />
          )
        })}
      </g>
    </svg>
  )
}

/** A line of light moving down the film while F13 works, with a seconds counter so the wait reads as work. */
export function Scanning({ label }: { label?: string }) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const start = Date.now()
    const t = setInterval(() => setElapsed(Math.round((Date.now() - start) / 1000)), 500)
    return () => clearInterval(t)
  }, [])
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[10%] bg-gradient-to-b from-transparent via-accent/25 to-transparent [animation:scan_2.4s_linear_infinite]" />
      {label && (
        <div className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 text-[13px] text-white backdrop-blur">
          {label} · {elapsed}s
        </div>
      )}
    </>
  )
}
