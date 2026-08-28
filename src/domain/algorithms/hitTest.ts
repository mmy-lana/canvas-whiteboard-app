import type { Shape } from '../../types/shapes'
import type { Vec2 } from '../../types/common'
import { bboxOf, hitTest } from '../shapes/shapeGeometry'
import { inflate, pointInRect } from '../../lib/geometry'

export interface HitResult {
  shape: Shape
  index: number
}

/** Topmost shape containing `point` (iterates z-order top-down). */
export function hitShapeAtPoint(shapes: Shape[], point: Vec2, tolerance: number): HitResult | null {
  for (let i = shapes.length - 1; i >= 0; i -= 1) {
    const shape = shapes[i]
    const tol = Math.max(tolerance, shape.style.strokeWidth / 2 + 2)
    const b = bboxOf(shape)
    if (!pointInRect(point, inflate(b, tol))) continue
    if (hitTest(shape, point, tol)) return { shape, index: i }
  }
  return null
}

export function topmostShapeAt(shapes: Shape[], point: Vec2, tolerance: number): Shape | null {
  const hit = hitShapeAtPoint(shapes, point, tolerance)
  return hit ? hit.shape : null
}