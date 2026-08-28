import type { Camera } from '../../types/document'

export const PRESENT_DURATION_MS = 450
export const REDUCED_MOTION_DURATION_MS = 0

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export interface CameraAnimation {
  cancel(): void
  done: Promise<void>
}

/**
 * Animate the camera from `from` to `to` with cubic ease.
 * Under `prefers-reduced-motion` the transition is instant.
 */
export function animateCamera(
  from: Camera,
  to: Camera,
  onFrame: (camera: Camera) => void,
): CameraAnimation {
  const reduced = prefersReducedMotion()
  const duration = reduced ? REDUCED_MOTION_DURATION_MS : PRESENT_DURATION_MS

  let rafId = 0
  let cancelled = false
  let resolveDone: () => void = () => {}
  const done = new Promise<void>((resolve) => {
    resolveDone = resolve
  })

  const start = performance.now()
  const step = (now: number) => {
    if (cancelled) {
      resolveDone()
      return
    }
    const elapsed = now - start
    const t = duration <= 0 ? 1 : Math.min(1, elapsed / duration)
    const e = easeInOutCubic(t)
    onFrame({
      x: from.x + (to.x - from.x) * e,
      y: from.y + (to.y - from.y) * e,
      zoom: from.zoom + (to.zoom - from.zoom) * e,
    })
    if (t < 1) {
      rafId = requestAnimationFrame(step)
    } else {
      resolveDone()
    }
  }

  rafId = requestAnimationFrame(step)

  return {
    cancel() {
      cancelled = true
      cancelAnimationFrame(rafId)
    },
    done,
  }
}