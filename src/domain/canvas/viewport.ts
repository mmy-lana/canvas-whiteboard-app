import type { Viewport } from '../../types/document'

/** Read CSS-pixel size and device pixel ratio for a container element. */
export function readViewport(el: HTMLElement): Viewport {
  const rect = el.getBoundingClientRect()
  return {
    width: Math.max(1, rect.width),
    height: Math.max(1, rect.height),
    dpr: window.devicePixelRatio || 1,
  }
}

/** Size the canvas backing store to `viewport` so drawing is retina-crisp. */
export function resizeCanvasToViewport(canvas: HTMLCanvasElement, viewport: Viewport): void {
  const width = Math.max(1, Math.round(viewport.width * viewport.dpr))
  const height = Math.max(1, Math.round(viewport.height * viewport.dpr))
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  canvas.style.width = `${viewport.width}px`
  canvas.style.height = `${viewport.height}px`
}

export function viewportKey(viewport: Viewport): string {
  return `${viewport.width}x${viewport.height}@${viewport.dpr}`
}

/**
 * Observe devicePixelRatio changes (monitor moves, zoomed browser UI) and
 * fire `onChange` whenever it flips. Returns an unsubscribe function.
 */
export function watchDpr(onChange: () => void): () => void {
  let mql: MediaQueryList | null = null
  let listener: (() => void) | null = null
  let active = true

  const setup = () => {
    if (!active) return
    const dpr = window.devicePixelRatio || 1
    mql = window.matchMedia(`(resolution: ${dpr}dppx)`)
    listener = () => {
      onChange()
      setup()
    }
    mql.addEventListener('change', listener, { once: true })
  }

  setup()
  return () => {
    active = false
    if (mql && listener) mql.removeEventListener('change', listener)
  }
}