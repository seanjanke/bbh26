import { useCallback, useEffect, useRef, useState } from 'react'
import { speak } from './api'

export type NarratorState = 'idle' | 'loading' | 'playing' | 'paused' | 'error'

/**
 * Reads a list of texts aloud one after another with Gradium, fetching the next one while the current one plays.
 * `index` tells the page which text is being read so it can highlight it.
 */
export function useNarrator(texts: string[], language: string) {
  const [state, setState] = useState<NarratorState>('idle')
  const [index, setIndex] = useState(-1)
  const audio = useRef<HTMLAudioElement | null>(null)
  const clips = useRef(new Map<number, Promise<string>>())
  const run = useRef(0)

  const clip = useCallback((i: number) => {
    if (!clips.current.has(i)) {
      const p = speak(texts[i], language).then((b) => URL.createObjectURL(b))
      p.catch(() => clips.current.delete(i))
      clips.current.set(i, p)
    }
    return clips.current.get(i)!
  }, [texts, language])

  const stop = useCallback(() => {
    run.current++
    audio.current?.pause()
    audio.current = null
    setIndex(-1)
    setState('idle')
  }, [])

  // New text or language: forget the clips.
  useEffect(() => {
    stop()
    const old = clips.current
    clips.current = new Map()
    return () => { old.forEach((p) => p.then(URL.revokeObjectURL).catch(() => {})) }
  }, [texts, language, stop])

  useEffect(() => () => { run.current++; audio.current?.pause() }, [])

  const playFrom = useCallback(async (start: number) => {
    const me = ++run.current
    for (let i = start; i < texts.length; i++) {
      if (run.current !== me) return
      setIndex(i)
      setState('loading')
      let url: string
      try { url = await clip(i) } catch { if (run.current === me) setState('error'); return }
      for (const next of [i + 1, i + 2]) if (next < texts.length) clip(next).catch(() => {})
      if (run.current !== me) return
      const a = new Audio(url)
      audio.current = a
      setState('playing')
      const ended = new Promise<void>((resolve) => { a.onended = () => resolve() })
      try { await a.play() } catch { if (run.current === me) setState('error'); return }
      await ended
    }
    if (run.current === me) { setIndex(-1); setState('idle'); audio.current = null }
  }, [texts, clip])

  const toggle = useCallback(() => {
    if (state === 'playing') { audio.current?.pause(); setState('paused'); return }
    if (state === 'paused' && audio.current) { audio.current.play(); setState('playing'); return }
    if (state === 'loading') { stop(); return }
    playFrom(0)
  }, [state, playFrom, stop])

  return { state, index, toggle, stop }
}
