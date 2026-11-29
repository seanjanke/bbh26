/**
 * Phone tilt. Android sends orientation events straight away. iOS only sends them after the page asks, and it may
 * only ask during a tap: so the first tap anywhere on the page asks (iOS then shows its own one-time prompt).
 * Taps that open the file picker are skipped, so the two prompts never collide; the next tap asks instead.
 */
type Requestable = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> }

let asked = false

function ask(e: Event) {
  const request = (window.DeviceOrientationEvent as Requestable | undefined)?.requestPermission
  if (!request || asked) return stop()
  if ((e.target as Element | null)?.closest?.('[data-picks-file]')) return
  asked = true
  stop()
  request.call(DeviceOrientationEvent).catch(() => {})
}

function stop() {
  document.removeEventListener('click', ask, true)
  document.removeEventListener('touchend', ask, true)
}

export function askForMotionOnFirstTap() {
  document.addEventListener('click', ask, true)
  document.addEventListener('touchend', ask, true)
}

/**
 * Follow the phone's tilt as -1..1 on each axis, relative to how it is being held. The resting position drifts
 * slowly toward the current one, so a phone held at any angle settles back to flat.
 */
export function followTilt(onTilt: (x: number, y: number) => void): () => void {
  let rest: { b: number; g: number } | null = null
  const RANGE = 18 // degrees of tilt for a full turn of the drawing
  const DRIFT = 0.02 // per event, how fast the resting position catches up

  function onOrientation(e: DeviceOrientationEvent) {
    if (e.beta == null || e.gamma == null) return
    // Map to the screen's axes, which turn with the phone in landscape.
    const angle = screen.orientation?.angle ?? 0
    let b = e.beta
    let g = e.gamma
    if (angle === 90) [b, g] = [g, -b]
    else if (angle === 270 || angle === -90) [b, g] = [-g, b]
    else if (angle === 180) [b, g] = [-b, -g]
    rest ??= { b, g }
    rest.b += (b - rest.b) * DRIFT
    rest.g += (g - rest.g) * DRIFT
    const clamp = (v: number) => Math.max(-1, Math.min(1, v))
    onTilt(clamp((g - rest.g) / RANGE), clamp((b - rest.b) / RANGE))
  }

  window.addEventListener('deviceorientation', onOrientation)
  return () => window.removeEventListener('deviceorientation', onOrientation)
}
