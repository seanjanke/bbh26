export type Side = 'right' | 'left' | 'both' | 'none'
export type Lobe = 'upper' | 'middle' | 'lower' | 'lingula' | 'whole' | 'none'
export type Zone = 'upper' | 'middle' | 'lower' | 'none'

export interface Finding { title: string; side: Side; lobe: Lobe; zone: Zone; plain: string; medical_name: string; medical_name_local: string }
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

export async function readReport(file: Blob): Promise<string> {
  const form = new FormData()
  form.append('report', file)
  return (await call<{ text: string }>('/api/read', { method: 'POST', body: form })).text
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

/** What changed in the current X-ray since the earlier one; measured in the current X-ray's frame. */
export function compare(current: Blob, earlier: Blob): Promise<Comparison> {
  const form = new FormData()
  form.append('current', current)
  form.append('earlier', earlier)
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

/** Languages Gradium can speak. The listen button is hidden for the others. */
export const VOICE_LANGUAGES = ['en', 'de', 'fr', 'es']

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
