import type { Camera, Viewport } from '../types/document'
import type { Vec2 } from '../types/common'

export function worldToScreen(p: Vec2, camera: Camera): Vec2 {
  return { x: (p.x - camera.x) * camera.zoom, y: (p.y - camera.y) * camera.zoom }
}

export function screenToWorld(s: Vec2, camera: Camera): Vec2 {
  return { x: s.x / camera.zoom + camera.x, y: s.y / camera.zoom + camera.y }
}

/**
 * Replace the context transform so drawing happens in world coordinates
 * at the given camera, including devicePixelRatio scaling.
 */
export function applyCameraToCtx(
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  dpr: number,
): void {
  const z = camera.zoom * dpr
  ctx.setTransform(z, 0, 0, z, -camera.x * z, -camera.y * z)
}

/** Identity transform scaled by dpr (screen/CSS-pixel drawing space). */
export function applyScreenCtx(ctx: CanvasRenderingContext2D, dpr: number): void {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

/** Screen-space bounding box for a world bbox under a camera. */
export function boundsToScreen(b: { x: number; y: number; w: number; h: number }, camera: Camera) {
  return {
    x: (b.x - camera.x) * camera.zoom,
    y: (b.y - camera.y) * camera.zoom,
    w: b.w * camera.zoom,
    h: b.h * camera.zoom,
  }
}

/** Viewport-relative fit: return a camera that shows `bounds` with padding. */
export function cameraForBounds(
  bounds: { x: number; y: number; w: number; h: number },
  viewport: Viewport,
  padding = 80,
): Camera {
  const pad = padding * 2
  const zoomX = bounds.w > 0 ? (viewport.width - pad) / bounds.w : 1
  const zoomY = bounds.h > 0 ? (viewport.height - pad) / bounds.h : 1
  const zoom = Math.max(0.1, Math.min(8, Math.min(zoomX, zoomY)))
  return {
    zoom,
    x: bounds.x + bounds.w / 2 - viewport.width / zoom / 2,
    y: bounds.y + bounds.h / 2 - viewport.height / zoom / 2,
  }
}