export type Side = 'right' | 'left' | 'both' | 'none'
export type Lobe = 'upper' | 'middle' | 'lower' | 'lingula' | 'whole' | 'none'
export type Zone = 'upper' | 'middle' | 'lower' | 'none'

export interface Finding { title: string; side: Side; lobe: Lobe; zone: Zone; plain: string }
export interface Explanation {
  headline: string
  sentences: { original: string; plain: string; kind: 'finding' | 'normal' | 'other' }[]
  terms: { term: string; plain: string }[]
  findings: Finding[]
  questions: string[]
}
export interface Redraw { svg: string; parts: string[]; width: number; height: number; image: string; cached: boolean }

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

export function explain(report: string, language: string): Promise<Explanation> {
  return call('/api/explain', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ report, language }),
  })
}

export interface ChangeLayer { direction: 'clearer' | 'denser'; level: number; d: string }
export interface Comparison { width: number; height: number; alignment: number; layers: ChangeLayer[] }

export function compare(first: Blob, second: Blob): Promise<Comparison> {
  const form = new FormData()
  form.append('first', first)
  form.append('second', second)
  return call('/api/compare', { method: 'POST', body: form })
}

export function lobes(): Promise<{ svg: string; parts: string[] }> {
  return call('/api/lobes', { method: 'GET' })
}

export const LANGUAGES: { code: string; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'de', label: 'Deutsch' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'ar', label: 'العربية' },
  { code: 'uk', label: 'Українська' },
  { code: 'pl', label: 'Polski' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
]
