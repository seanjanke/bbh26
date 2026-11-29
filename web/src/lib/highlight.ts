import type { Finding, Zone } from './api'

const ZONE_OF_LOBE: Record<string, Zone> = { upper: 'upper', middle: 'middle', lingula: 'middle', lower: 'lower' }

function zoneOf(f: Finding): Zone | 'all' {
  if (f.zone !== 'none') return f.zone
  if (f.lobe === 'whole') return 'all'
  return ZONE_OF_LOBE[f.lobe] ?? 'all'
}

function boxes(root: Element, selector: string) {
  return [...root.querySelectorAll<SVGGraphicsElement>(selector)].map((el) => ({ el, box: el.getBBox() }))
}

/**
 * The lung shapes of a redraw. F13 draws lung tissue as dark grey shapes between the ribs, but does not always name
 * them "lung" (on some X-rays most are named "rib"). So: anything named lung, plus any dark grey shape that is not
 * a backdrop. Bones are drawn light, so they never match.
 */
export function lungParts(root: Element): SVGGraphicsElement[] {
  const svg = root.querySelector('svg')
  const vb = svg?.viewBox.baseVal
  const max = vb && vb.width ? vb.width * vb.height * 0.3 : Infinity
  return [...root.querySelectorAll<SVGGraphicsElement>('[data-part]')].filter((el) => {
    if (el.getAttribute('data-part') === 'lung') return true
    const rgb = el.querySelector('path')?.getAttribute('fill')?.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
    if (!rgb) return false
    const [r, g, b] = rgb.slice(1).map((h) => parseInt(h, 16))
    const box = el.getBBox()
    return Math.max(r, g, b) < 150 && Math.max(r, g, b) > 40 && Math.max(r, g, b) - Math.min(r, g, b) < 24 && box.width * box.height < max
  })
}

/** On the patient's own redraw: mark the lung shapes on the finding's side and height.
 *  Patient right is image left on a frontal film. The area is approximate: one third of that lung. */
export function markRedraw(root: Element, findings: Finding[]) {
  const lungs = lungParts(root).map((el) => ({ el, box: el.getBBox() }))
  root.querySelectorAll('.is-finding').forEach((el) => el.classList.remove('is-finding'))
  if (!lungs.length) return
  const minX = Math.min(...lungs.map((l) => l.box.x))
  const maxX = Math.max(...lungs.map((l) => l.box.x + l.box.width))
  const mid = (minX + maxX) / 2
  for (const f of findings) {
    if (f.side === 'none') continue
    const zone = zoneOf(f)
    const onSide = lungs.filter(({ box }) => {
      const cx = box.x + box.width / 2
      return f.side === 'both' || (f.side === 'right' ? cx < mid : cx >= mid)
    })
    if (!onSide.length) continue
    const top = Math.min(...onSide.map((l) => l.box.y))
    const bottom = Math.max(...onSide.map((l) => l.box.y + l.box.height))
    const third = (bottom - top) / 3
    const range = { upper: [0, 1], middle: [1, 2], lower: [2, 3], all: [0, 3] }[zone === 'none' ? 'all' : zone]
    for (const { el, box } of onSide) {
      const cy = box.y + box.height / 2
      if (cy >= top + range[0] * third && cy < top + range[1] * third + 0.01) el.classList.add('is-finding')
    }
  }
}

const LOBE_PART: Record<string, string> = {
  upper: 'upper lobe of lung', middle: 'middle lobe of lung', lower: 'lower lobe of lung', lingula: 'lingula',
}

/** On the lobe diagram: light up the named lobe, dim the rest of the lung. */
export function markLobes(root: Element, findings: Finding[]) {
  const svg = root.querySelector('svg')
  if (!svg) return
  const vb = svg.viewBox.baseVal
  const mid = vb.x + vb.width / 2
  const lobes = boxes(root, '[data-part$="lobe of lung"], [data-part="lingula"]')
  const hits = new Set<Element>()
  for (const f of findings) {
    for (const { el, box } of lobes) {
      const cx = box.x + box.width / 2
      const sideOk = f.side === 'both' || (f.side === 'right' ? cx < mid : f.side === 'left' ? cx >= mid : false)
      const lobeOk = f.lobe === 'whole' || el.getAttribute('data-part') === LOBE_PART[f.lobe]
      if (sideOk && lobeOk) hits.add(el)
    }
  }
  for (const { el } of lobes) {
    el.classList.toggle('is-finding', hits.has(el))
    el.classList.toggle('is-dim', hits.size > 0 && !hits.has(el))
  }
  // Airways keep F13's red otherwise, which competes with the finding: draw them in the same quiet grey.
  for (const el of root.querySelectorAll<SVGElement>('[data-part]')) {
    if (!lobes.some((l) => l.el === el)) el.classList.add('is-dim')
  }
}
