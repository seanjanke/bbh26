import DOMPurify from 'dompurify'
import { useLayoutEffect, type RefObject } from 'react'

/**
 * Put an F13 drawing into the page. The server already rebuilds it from an allow-list; DOMPurify is a second
 * guard on the client, and the result is inserted as DOM nodes, never as an HTML string.
 * Declare this before any layout effect that reads the drawing.
 */
export function useSvg(ref: RefObject<HTMLElement | null>, svg: string | null | undefined) {
  useLayoutEffect(() => {
    const host = ref.current
    if (!host) return
    if (!svg) { host.replaceChildren(); return }
    const clean = DOMPurify.sanitize(svg, { USE_PROFILES: { svg: true }, RETURN_DOM_FRAGMENT: true })
    host.replaceChildren(clean)
  }, [ref, svg])
}
