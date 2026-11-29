import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, type MouseEvent, type PointerEvent } from 'react'
import type { Finding } from '../lib/api'
import { lungParts, markRedraw } from '../lib/highlight'
import { followTilt } from '../lib/motion'
import { kindOf, type Kind, type Side } from '../lib/parts'
import { useSvg } from '../lib/svg'

/** A part of the drawing someone tapped. `group` is shared by all shapes that light up together (both halves of a lung). */
export interface Pick { group: string; kind: Kind | 'finding'; side: Side; name: string }

interface Props { svg: string; findings: Finding[]; picked?: string | null; onPick?: (pick: Pick | null) => void; className?: string }

/** Back to front. Anything F13 names that fits none of these goes with the ribs. */
type LayerKey = 'spine' | 'lungs' | 'ribs' | 'shoulders' | 'finding'
const ORDER: LayerKey[] = ['spine', 'lungs', 'ribs', 'shoulders', 'finding']

const PERSPECTIVE = 1100 // px
const TILT = 12 // deg, at the edge of the drawing
const GAP = 14 // px between layers
const SVG_NS = 'http://www.w3.org/2000/svg'

function layerOf(el: Element, lungs: Set<Element>): LayerKey {
  if (lungs.has(el)) return 'lungs'
  const part = el.getAttribute('data-part') ?? ''
  if (/vertebra|sacrum|spine/.test(part)) return 'spine'
  if (/clavicle|scapula|humerus|shoulder/.test(part)) return 'shoulders'
  return 'ribs'
}

/**
 * F13's redraw as a stack of layers in CSS 3D: the spine at the back, then the lungs, the ribs, the shoulder bones,
 * and the finding in front. It tilts toward the pointer, and the layers part a little as it does.
 * Each layer is its own <svg> with the redraw's viewBox, so the layers line up exactly when flat.
 */
export function TiltDrawing({ svg, findings, picked = null, onPick, className = '' }: Props) {
  const source = useRef<HTMLDivElement>(null)
  const layers = useRef<Partial<Record<LayerKey, HTMLDivElement | null>>>({})
  const filterId = `finding-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const flat = useReducedMotion() ?? false // reduced motion: a flat drawing, no tilt

  const pointerX = useMotionValue(0) // -1..1 across the drawing
  const pointerY = useMotionValue(0)
  const spring = { stiffness: 140, damping: 18, mass: 0.6 }
  const rotateX = useSpring(useTransform(() => -pointerY.get() * TILT), spring)
  const rotateY = useSpring(useTransform(() => pointerX.get() * TILT), spring)

  useSvg(source, svg)

  // Sort F13's shapes into layers, each a copy of the drawing that holds only its own shapes.
  useLayoutEffect(() => {
    const root = source.current
    const base = root?.querySelector('svg')
    if (!root || !base) return
    const lungs = new Set<Element>(lungParts(root))
    markRedraw(root, findings)
    const sheet = () => {
      const s = base.cloneNode(false) as SVGSVGElement
      s.removeAttribute('id')
      s.setAttribute('aria-hidden', 'true')
      return s
    }
    const sheets = Object.fromEntries(ORDER.map((k) => [k, sheet()])) as Record<LayerKey, SVGSVGElement>
    const vb = base.viewBox.baseVal
    const sideOf = (el: Element, paired: boolean): Side => {
      const b = (el as SVGGraphicsElement).getBBox()
      const off = (b.x + b.width / 2 - (vb.x + vb.width / 2)) / vb.width
      if (!paired && Math.abs(off) < 0.06) return 'middle'
      return off < 0 ? 'right' : 'left' // patient right is image left
    }
    let n = 0
    for (const el of root.querySelectorAll('[data-part]')) {
      if (el.parentElement?.closest('[data-part]')) continue // nested parts travel with their parent
      const copy = el.cloneNode(true) as Element
      // What a tap on this shape explains. Lungs are found by colour, since F13 sometimes names them "rib".
      const name = el.getAttribute('data-part') ?? ''
      const kind: Kind = lungs.has(el) ? 'lung' : kindOf(name)
      const side = sideOf(el, kind === 'lung')
      const single = kind === 'rib' || kind === 'cartilage' || kind === 'other'
      copy.setAttribute('data-group', single ? `${kind}-${n++}` : `${kind}-${side}`)
      copy.setAttribute('data-kind', kind)
      copy.setAttribute('data-side', side)
      copy.removeAttribute('id')
      copy.classList.remove('is-finding')
      copy.querySelectorAll('[id]').forEach((c) => c.removeAttribute('id'))
      sheets[layerOf(el, lungs)].append(copy)
    }
    // The finding: its lung shapes merged into one area, a soft orange fill with a clear edge.
    const shapes = [...root.querySelectorAll('.is-finding path')]
    const area = document.createElementNS(SVG_NS, 'g')
    area.setAttribute('filter', `url(#${filterId})`)
    area.setAttribute('class', 'tilt-finding')
    area.setAttribute('data-group', 'finding')
    area.setAttribute('data-kind', 'finding')
    area.setAttribute('data-side', 'middle')
    for (const p of shapes) {
      const copy = document.createElementNS(SVG_NS, 'path')
      copy.setAttribute('d', p.getAttribute('d') ?? '')
      area.append(copy)
    }
    sheets.finding.append(findingFilter(filterId), area)
    for (const k of ORDER) layers.current[k]?.replaceChildren(sheets[k])
  }, [svg, findings, filterId])

  // Light up what was tapped, in every layer.
  useEffect(() => {
    for (const el of Object.values(layers.current)) {
      el?.querySelectorAll('[data-group]').forEach((g) => g.classList.toggle('is-picked', g.getAttribute('data-group') === picked))
    }
  }, [picked, svg, findings])

  // On a phone, tilting the phone tilts the drawing; the drawing stays put in space as the phone turns.
  useEffect(() => (flat ? undefined : followTilt((x, y) => { pointerX.set(-x); pointerY.set(-y) })), [flat, pointerX, pointerY])

  function onClick(e: MouseEvent<HTMLDivElement>) {
    if (!onPick) return
    const g = (e.target as Element).closest('[data-group]')
    const group = g?.getAttribute('data-group') ?? null
    onPick(!g || !group || group === picked ? null : {
      group,
      kind: g.getAttribute('data-kind') as Pick['kind'],
      side: g.getAttribute('data-side') as Side,
      name: g.getAttribute('data-part') ?? '',
    })
  }

  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (flat || e.pointerType === 'touch') return
    const r = e.currentTarget.getBoundingClientRect()
    pointerX.set(clamp(((e.clientX - r.left) / r.width) * 2 - 1))
    pointerY.set(clamp(((e.clientY - r.top) / r.height) * 2 - 1))
  }
  function onLeave() {
    pointerX.set(0)
    pointerY.set(0)
  }

  return (
    <div
      className={`relative size-full select-none ${className}`}
      style={{ perspective: PERSPECTIVE }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onClick={onClick}
    >
      {/* The sanitised drawing, kept invisible: it is only read to sort and measure the shapes. */}
      <div ref={source} aria-hidden className="pointer-events-none invisible absolute inset-0 [&>svg]:block [&>svg]:size-full" />

      <motion.div
        role="img"
        aria-label="Your X-Ray, redrawn by F13 in layers. Tap a part to see what it is."
        className="absolute inset-0"
        style={flat ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
      >
        {ORDER.map((k, i) => (
          <Layer key={k} index={i} flat={flat} isFinding={k === 'finding'} ref={(el) => { layers.current[k] = el }} />
        ))}
      </motion.div>
    </div>
  )
}

interface LayerProps {
  index: number
  flat: boolean
  isFinding: boolean
  ref: (el: HTMLDivElement | null) => void
}

/**
 * One layer, pushed toward the viewer by `index` gaps. Perspective makes nearer layers look larger; the scale
 * cancels that exactly, so the stack lines up with the X-Ray when flat and only parts when tilted.
 */
function Layer({ index, flat, isFinding, ref }: LayerProps) {
  const z = GAP * index
  const transform = `translateZ(${z}px) scale(${(PERSPECTIVE - z) / PERSPECTIVE})`
  return (
    <div
      ref={ref}
      // A faint contact shadow keeps the light bones readable on the light plate.
      className={`tilt-layer absolute inset-0 [&>svg]:block [&>svg]:size-full ${isFinding ? '' : 'drop-shadow-[0_1px_1.5px_rgb(0_0_0/0.16)]'} ${isFinding && !flat ? '[&_.tilt-finding]:[animation:finding-pulse_2.4s_ease-in-out_infinite]' : ''}`}
      style={flat ? undefined : { transform }}
    />
  )
}

/** Close the gaps between the rib-separated lung shapes, soften the edge, then fill + outline in orange. */
function findingFilter(id: string) {
  const ns = (tag: string, attrs: Record<string, string>, children: Element[] = []) => {
    const el = document.createElementNS(SVG_NS, tag)
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
    el.append(...children)
    return el
  }
  return ns('defs', {}, [
    ns('filter', { id, x: '-20%', y: '-20%', width: '140%', height: '140%', 'color-interpolation-filters': 'sRGB' }, [
      ns('feMorphology', { in: 'SourceAlpha', operator: 'dilate', radius: '22', result: 'grown' }),
      ns('feMorphology', { in: 'grown', operator: 'erode', radius: '22', result: 'closed' }),
      ns('feGaussianBlur', { in: 'closed', stdDeviation: '2', result: 'shape' }),
      ns('feComponentTransfer', { in: 'shape', result: 'fill' }, [ns('feFuncA', { type: 'linear', slope: '0.45' })]),
      ns('feMorphology', { in: 'shape', operator: 'dilate', radius: '5', result: 'outer' }),
      ns('feComposite', { in: 'outer', in2: 'shape', operator: 'out', result: 'edge' }),
      ns('feMerge', { result: 'mask' }, [ns('feMergeNode', { in: 'fill' }), ns('feMergeNode', { in: 'edge' })]),
      ns('feFlood', { 'flood-color': '#26b7ff', result: 'color' }),
      ns('feComposite', { in: 'color', in2: 'mask', operator: 'in' }),
    ]),
  ])
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v))
