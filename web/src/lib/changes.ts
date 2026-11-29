import type { Comparison } from './api'

export type Direction = 'denser' | 'clearer'
export interface LungChange { side: 'right' | 'left'; direction: Direction; share: number; part: 'upper' | 'middle' | 'lower' }

const W = 256 // measuring resolution: plenty for a percentage
const MIN_SHARE = 0.03 // below this, a change is more likely exposure or position than the lung

/**
 * How much of each lung changed. The lungs are the shapes F13 named "lung" on the current X-ray (patient's right is
 * image left); the changes are the measured regions. Both are rasterised, the lung gaps between ribs are closed,
 * and we count pixels. A share of area on the image, not a clinical measurement.
 */
export function measure(lungs: SVGPathElement[], viewBox: string, changes: Comparison): LungChange[] {
  const [, , vw, vh] = viewBox.split(/\s+/).map(Number)
  if (!vw || !vh || !lungs.length) return []
  const H = Math.round((W * changes.height) / changes.width)
  const mid = vw / 2

  const out: LungChange[] = []
  for (const side of ['right', 'left'] as const) {
    const own = lungs.filter((p) => { const b = p.getBBox(); return (b.x + b.width / 2 < mid) === (side === 'right') })
    if (!own.length) continue
    const lung = close(raster(own.map((p) => p.getAttribute('d') ?? ''), W / vw, H / vh, H), H, 6)
    const lungArea = count(lung)
    if (!lungArea) continue
    let top = H, bottom = 0 // the lung's height on the image, to say upper / middle / lower part
    for (let i = 0; i < lung.length; i++) if (lung[i]) { const y = (i / W) | 0; top = Math.min(top, y); bottom = Math.max(bottom, y) }

    for (const direction of ['denser', 'clearer'] as const) {
      const d = changes.layers.find((l) => l.direction === direction && l.level === 1)?.d
      if (!d) continue
      const changed = raster([d], W / changes.width, H / changes.height, H)
      let n = 0, ySum = 0
      for (let i = 0; i < lung.length; i++) if (lung[i] && changed[i]) { n++; ySum += (i / W) | 0 }
      const share = n / lungArea
      if (share < MIN_SHARE) continue
      const y = (ySum / n - top) / Math.max(1, bottom - top)
      out.push({ side, direction, share, part: y < 0.38 ? 'upper' : y > 0.62 ? 'lower' : 'middle' })
    }
  }
  return out.sort((a, b) => b.share - a.share)
}

export function describe(c: LungChange): string {
  const look = c.direction === 'denser' ? 'whiter (denser)' : 'darker (clearer)'
  return `The ${c.part} part of your ${c.side} lung looks ${look} than before. That is about ${Math.round(c.share * 100)}% of the lung.`
}

function raster(paths: string[], sx: number, sy: number, H: number): Uint8Array {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.setTransform(sx, 0, 0, sy, 0, 0)
  for (const d of paths) ctx.fill(new Path2D(d), 'evenodd')
  const px = ctx.getImageData(0, 0, W, H).data
  const mask = new Uint8Array(W * H)
  for (let i = 0; i < mask.length; i++) mask[i] = px[i * 4 + 3] > 127 ? 1 : 0
  return mask
}

/** Morphological closing (dilate, then erode) with a square of radius r: fills the gaps ribs leave in the lung. */
function close(mask: Uint8Array, H: number, r: number) {
  const grow = (m: Uint8Array, on: number) => {
    const pass = (src: Uint8Array, dx: number, dy: number) => {
      const dst = new Uint8Array(src.length)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let hit = 1 - on
        for (let k = -r; k <= r && hit !== on; k++) {
          const xx = x + k * dx, yy = y + k * dy
          if (xx >= 0 && yy >= 0 && xx < W && yy < H && src[yy * W + xx] === on) hit = on
        }
        dst[y * W + x] = hit
      }
      return dst
    }
    return pass(pass(m, 1, 0), 0, 1)
  }
  return grow(grow(mask, 1), 0)
}

function count(mask: Uint8Array) {
  let n = 0
  for (const v of mask) n += v
  return n
}
