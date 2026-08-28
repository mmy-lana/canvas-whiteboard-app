import type { Camera } from '../../types/document'
import type { Vec2 } from '../../types/common'
import { clamp } from '../../lib/math'

export const MIN_ZOOM = 0.1
export const MAX_ZOOM = 8

export function clampZoom(zoom: number): number {
  return clamp(zoom, MIN_ZOOM, MAX_ZOOM)
}

/** Pan the camera by a world-space delta. */
export function panBy(camera: Camera, dx: number, dy: number): Camera {
  return { ...camera, x: camera.x + dx, y: camera.y + dy }
}

/**
 * Zoom keeping the given world point fixed under the cursor:
 * the world point under the cursor before zoom stays under the cursor after.
 */
export function zoomAtPoint(camera: Camera, point: Vec2, newZoom: number): Camera {
  const zoom = clampZoom(newZoom)
  const ratio = camera.zoom / zoom
  return {
    x: point.x - (point.x - camera.x) * ratio,
    y: point.y - (point.y - camera.y) * ratio,
    zoom,
  }
}

export function resetCamera(zoom = 1): Camera {
  return { x: 0, y: 0, zoom }
}

export function cameraEqual(a: Camera, b: Camera): boolean {
  return a.x === b.x && a.y === b.y && a.zoom === b.zoom
}