import { useCallback } from 'react'
import type { CanvasEngine } from './useCanvasEngine'

export interface CameraControls {
  zoomIn(): void
  zoomOut(): void
  zoomTo(zoom: number): void
  fit(): void
  reset(): void
}

/** Camera helpers for zoom UI (zoom buttons, fit-to-content, reset). */
export function useCameraControls(engine: CanvasEngine): CameraControls {
  const zoomIn = useCallback(() => engine.zoomBy(1.25), [engine])
  const zoomOut = useCallback(() => engine.zoomBy(1 / 1.25), [engine])
  const fit = useCallback(() => engine.fitContent(), [engine])
  const reset = useCallback(() => engine.resetView(), [engine])
  const zoomTo = useCallback((zoom: number) => {
    const vp = engine.getViewport()
    engine.zoomAtScreen(vp.width / 2, vp.height / 2, zoom)
  }, [engine])
  return { zoomIn, zoomOut, zoomTo, fit, reset }
}