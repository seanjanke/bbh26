export type Side = 'right' | 'left' | 'both' | 'none'
export type Lobe = 'upper' | 'middle' | 'lower' | 'lingula' | 'whole' | 'none'
export type Zone = 'upper' | 'middle' | 'lower' | 'none'

export interface Finding { title: string; side: Side; lobe: Lobe; zone: Zone; plain: string; medical_name: string; medical_name_local: string }
export interface Explanation {
  headline: string
  summary: string[]
  findings: Finding[]
  faq: { question: string; answer: string }[]
}
export interface Redraw { svg: string; parts: string[]; width: number; height: number; image: string; cached: boolean }

const IMAGES = ['image/png', 'image/jpeg', 'image/webp']
/** What the file pickers offer: images, and DICOM, the format hospitals store X-Rays in. */
export const ACCEPT = [...IMAGES, '.dcm', '.dicom', 'application/dicom'].join(',')

/** An image the browser can show. DICOM (or anything else) goes to the server, which reads out the picture. */
export async function toImage(file: File): Promise<Blob> {
  if (IMAGES.includes(file.type)) return file
  const form = new FormData()
  form.append('file', file)
  const res = await fetch('/api/convert', { method: 'POST', body: form })
  if (res.ok) return res.blob()
  if (res.status === 400) throw new Error('Please choose an X-Ray as PNG, JPEG or DICOM.')
  throw new Error((await res.json().catch(() => ({}))).detail ?? `Could not read this file (${res.status}).`)
}

async function call<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, init)
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.detail ?? `Request failed (${res.status})`)
  return body as T
}

export function redraw(image: Blob): Promise<Redraw> {
  const form = new FormData()
  form.append('image', image)
  return call('/api/redraw', { method: 'POST', body: form })
}

export function explain(image: Blob): Promise<Explanation> {
  const form = new FormData()
  form.append('image', image)
  return call('/api/explain', { method: 'POST', body: form })
}

export interface ChangeLayer { direction: 'clearer' | 'denser'; level: number; d: string }
export interface Comparison { width: number; height: number; alignment: number; layers: ChangeLayer[] }

/** What changed in the current X-Ray since the earlier one; measured in the current X-Ray's frame. */
export function compare(current: Blob, earlier: Blob): Promise<Comparison> {
  const form = new FormData()
  form.append('current', current)
  form.append('earlier', earlier)
  return call('/api/compare', { method: 'POST', body: form })
}

export function lobes(): Promise<{ svg: string; parts: string[] }> {
  return call('/api/lobes', { method: 'GET' })
}

export async function speak(text: string, language: string): Promise<Blob> {
  const res = await fetch('/api/speak', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language }),
  })
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail ?? `Speech failed (${res.status})`)
  return res.blob()
}

export interface Source { title: string; url: string; site: string }

export function sources(topic: string, language: string): Promise<{ sources: Source[] }> {
  return call('/api/sources', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic, language }),
  })
}

/** For display: "X-Ray" with a non-breaking hyphen, so a line never ends in "X-". */
export const nb = (text: string) => text.replace(/X-Ray/g, 'X‑Ray')
