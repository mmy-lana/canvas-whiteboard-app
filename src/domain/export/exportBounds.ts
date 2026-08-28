import type { Bounds } from '../../types/common'
import type { Shape } from '../../types/shapes'
import { bboxOf } from '../shapes/shapeGeometry'
import { unionBoundsMany } from '../../lib/geometry'

export const EXPORT_PADDING = 48
export const EXPORT_MIN_SIZE = 32

export function contentBounds(shapes: Shape[]): Bounds | null {
  const bounds = shapes.map((s) => bboxOf(s))
  return unionBoundsMany(bounds)
}

/** Export viewBox with padding, never collapsing below a minimum size. */
export function exportViewBox(shapes: Shape[], padding = EXPORT_PADDING): Bounds {
  const content = contentBounds(shapes) ?? { x: 0, y: 0, w: 0, h: 0 }
  const w = Math.max(content.w, EXPORT_MIN_SIZE) + padding * 2
  const h = Math.max(content.h, EXPORT_MIN_SIZE) + padding * 2
  return { x: content.x - padding, y: content.y - padding, w, h }
}