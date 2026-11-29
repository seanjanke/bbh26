import { useLayoutEffect, useRef, useState } from 'react'
import type { Comparison, Finding, Redraw } from './api'
import { measure, type LungChange } from './changes'
import { lungParts, markRedraw } from './highlight'
import { useSvg } from './svg'

export interface LungShape { d: string; right: boolean }

/** What F13's redraw tells us about this patient's chest, in the redraw's frame (its viewBox). */
export interface Anatomy {
  viewBox: string
  /** The lung shapes on the finding's side and height. */
  finding: string[]
  /** All lung shapes, with the patient's side (patient right is image left). */
  lungs: LungShape[]
  /** How much of each lung changed since the earlier X-Ray. Empty without a comparison. */
  changed: LungChange[]
}

/**
 * Reads the anatomy from F13's redraw. The SVG goes into a hidden host so the browser can lay it out (shape
 * bounds need a rendered element); every panel then draws from the plain shapes, not from the markup.
 * Render the returned `host` as `<div ref={host} className="drawing ..." />`, invisible but not display:none.
 */
export function useAnatomy(redraw: Redraw | null, findings: Finding[], changes: Comparison | null) {
  const host = useRef<HTMLDivElement>(null)
  const [anatomy, setAnatomy] = useState<Anatomy | null>(null)
  useSvg(host, redraw?.svg)

  useLayoutEffect(() => {
    const root = host.current
    if (!redraw || !root) { setAnatomy(null); return }
    const viewBox = redraw.svg.match(/viewBox="([^"]+)"/)?.[1] ?? `0 0 ${redraw.width} ${redraw.height}`
    const mid = Number(viewBox.split(/\s+/)[2]) / 2
    markRedraw(root, findings)
    const lungs = lungParts(root).flatMap((g) => [...g.querySelectorAll<SVGPathElement>('path')])
    setAnatomy({
      viewBox,
      finding: [...root.querySelectorAll('.is-finding path')].map((p) => p.getAttribute('d') ?? ''),
      lungs: lungs.map((p) => { const b = p.getBBox(); return { d: p.getAttribute('d') ?? '', right: b.x + b.width / 2 < mid } }),
      changed: changes ? measure(lungs, viewBox, changes) : [],
    })
  }, [redraw, findings, changes])

  return { host, anatomy }
}
